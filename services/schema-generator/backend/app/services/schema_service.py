import uuid
from datetime import UTC, datetime
from typing import Dict, Any, List, Optional
from app.database import get_db
from app.models.proposal import (
    SchemaProposal,
    ApprovedSchema,
    AuditLog,
    ProposalStatus,
    AuditAction,
)
from app.services.validation_service import ensure_supported_work, validate_and_enforce_schema, generate_json_schema
from app.services.ai_service import AIService


def schema_document_with_work(doc: Dict[str, Any]) -> Dict[str, Any]:
    return {**doc, "schema_definition": ensure_supported_work(doc["schema_definition"])}


class SchemaService:
    def __init__(self):
        self.db = get_db()
        self.ai_service = AIService()

    async def generate_proposal(
        self,
        property_name: str,
        created_by: str,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
    ) -> Dict[str, Any]:
        ai_result = await self.ai_service.generate_schema(property_name, api_key, model)
        schema_def = ensure_supported_work(ai_result["schema_definition"])

        proposal_id = str(uuid.uuid4())
        proposal = SchemaProposal(
            proposal_id=proposal_id,
            property_name=property_name,
            schema_definition=schema_def,
            status=ProposalStatus.PENDING_APPROVAL,
            ai_provider=ai_result["ai_provider"],
            ai_model=ai_result["ai_model"],
            created_by=created_by,
        )

        await self.db.schema_proposals.insert_one(proposal.model_dump(by_alias=True, exclude={"id"}))

        await self._log_audit(
            user_id=created_by,
            action=AuditAction.SCHEMA_GENERATION,
            target_id=proposal_id,
            target_type="proposal",
            details={"property_name": property_name, "ai_provider": ai_result["ai_provider"]},
        )

        return {
            "proposal_id": proposal_id,
            "schema": schema_def,
            "status": ProposalStatus.PENDING_APPROVAL.value,
        }

    async def get_proposal(self, proposal_id: str) -> Optional[Dict[str, Any]]:
        doc = await self.db.schema_proposals.find_one({"proposal_id": proposal_id})
        return schema_document_with_work(doc) if doc else None

    async def list_proposals(
        self,
        status: Optional[str] = None,
        property_name: Optional[str] = None,
        limit: int = 20,
        offset: int = 0,
    ) -> List[Dict[str, Any]]:
        query = {}
        if status:
            query["status"] = status
        if property_name:
            query["property_name"] = {"$regex": property_name, "$options": "i"}

        cursor = self.db.schema_proposals.find(query).sort("created_at", -1).skip(offset).limit(limit)
        return [schema_document_with_work(doc) for doc in await cursor.to_list(length=limit)]

    async def update_proposal(
        self,
        proposal_id: str,
        schema_definition: Dict[str, Any],
        updated_by: str,
    ) -> Optional[Dict[str, Any]]:
        validation_result = validate_and_enforce_schema(schema_definition)
        if not validation_result["valid"]:
            raise ValueError(f"Schema validation failed: {', '.join(validation_result['errors'])}")

        schema_def = validation_result["schema"]
        schema_def["json_schema"] = generate_json_schema(schema_def)

        result = await self.db.schema_proposals.find_one_and_update(
            {"proposal_id": proposal_id},
            {
                "$set": {
                    "schema_definition": schema_def,
                    "updated_at": datetime.utcnow(),
                },
                "$inc": {"revision_number": 1},
            },
            return_document=True,
        )

        if result:
            await self._log_audit(
                user_id=updated_by,
                action=AuditAction.SCHEMA_MODIFICATION,
                target_id=proposal_id,
                target_type="proposal",
                details={"revision_number": result.get("revision_number", 1)},
            )

        return result

    async def revise_proposal(
        self,
        proposal_id: str,
        revision_instruction: str,
        requested_by: str,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        proposal = await self.get_proposal(proposal_id)
        if not proposal:
            return None

        if proposal["status"] != ProposalStatus.PENDING_APPROVAL.value:
            raise ValueError("Can only revise proposals with pending_approval status")

        ai_result = await self.ai_service.revise_schema(
            proposal["schema_definition"],
            revision_instruction,
            api_key,
            model,
        )
        schema_def = ai_result["schema_definition"]

        result = await self.db.schema_proposals.find_one_and_update(
            {"proposal_id": proposal_id},
            {
                "$set": {
                    "schema_definition": schema_def,
                    "updated_at": datetime.utcnow(),
                    "ai_provider": ai_result["ai_provider"],
                    "ai_model": ai_result["ai_model"],
                },
                "$inc": {"revision_number": 1},
            },
            return_document=True,
        )

        if result:
            await self._log_audit(
                user_id=requested_by,
                action=AuditAction.AI_REVISION_REQUEST,
                target_id=proposal_id,
                target_type="proposal",
                details={"revision_instruction": revision_instruction, "revision_number": result.get("revision_number", 1)},
            )

        return result

    async def reject_proposal(
        self,
        proposal_id: str,
        reason: str,
        rejected_by: str,
    ) -> Optional[Dict[str, Any]]:
        result = await self.db.schema_proposals.find_one_and_update(
            {"proposal_id": proposal_id, "status": ProposalStatus.PENDING_APPROVAL.value},
            {
                "$set": {
                    "status": ProposalStatus.REJECTED.value,
                    "rejection_reason": reason,
                    "reviewed_by": rejected_by,
                    "reviewed_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow(),
                }
            },
            return_document=True,
        )

        if result:
            await self._log_audit(
                user_id=rejected_by,
                action=AuditAction.PROPOSAL_REJECTION,
                target_id=proposal_id,
                target_type="proposal",
                details={"rejection_reason": reason},
            )

        return result

    async def approve_proposal(
        self,
        proposal_id: str,
        approved_by: str,
    ) -> Optional[Dict[str, Any]]:
        proposal = await self.db.schema_proposals.find_one_and_update(
            {"proposal_id": proposal_id, "status": ProposalStatus.PENDING_APPROVAL.value},
            {
                "$set": {
                    "status": ProposalStatus.APPROVED.value,
                    "reviewed_by": approved_by,
                    "reviewed_at": datetime.utcnow(),
                    "updated_at": datetime.utcnow(),
                }
            },
            return_document=True,
        )

        if not proposal:
            return None

        schema_id = f"schema_{uuid.uuid4().hex[:12]}"
        approved_schema = ApprovedSchema(
            schema_id=schema_id,
            property_name=proposal["property_name"],
            schema_definition=ensure_supported_work(proposal["schema_definition"]),
            version=1,
            approved_by=approved_by,
        )

        await self.db.schemas.insert_one(approved_schema.model_dump(by_alias=True, exclude={"id"}))

        await self._log_audit(
            user_id=approved_by,
            action=AuditAction.SCHEMA_APPROVAL,
            target_id=proposal_id,
            target_type="proposal",
            details={"schema_id": schema_id, "version": 1},
        )

        await self._log_audit(
            user_id=approved_by,
            action=AuditAction.SCHEMA_PUBLICATION,
            target_id=schema_id,
            target_type="schema",
            details={"property_name": proposal["property_name"], "version": 1},
        )

        return {"proposal": proposal, "schema": approved_schema}

    async def get_approved_schema(self, schema_id: str) -> Optional[Dict[str, Any]]:
        doc = await self.db.schemas.find_one({"schema_id": schema_id, "removed_at": None})
        return schema_document_with_work(doc) if doc else None

    async def remove_approved_schema(self, schema_id: str, removed_by: str) -> None:
        await self.db.schemas.update_many(
            {"schema_id": schema_id, "removed_at": None},
            {"$set": {"removed_at": datetime.now(UTC), "removed_by": removed_by}},
        )

    async def get_approved_schema_by_name(self, property_name: str) -> Optional[Dict[str, Any]]:
        doc = await self.db.schemas.find_one(
            {"property_name": property_name, "removed_at": None},
            sort=[("version", -1)],
        )
        return schema_document_with_work(doc) if doc else None

    async def list_approved_schemas(
        self,
        property_name: Optional[str] = None,
        limit: int = 20,
        offset: int = 0,
    ) -> List[Dict[str, Any]]:
        query: dict[str, Any] = {"removed_at": None}
        if property_name:
            query["property_name"] = {"$regex": property_name, "$options": "i"}

        cursor = self.db.schemas.find(query).sort("approved_at", -1).skip(offset).limit(limit)
        return [schema_document_with_work(doc) for doc in await cursor.to_list(length=limit)]

    async def get_schema_versions(self, schema_id: str) -> List[Dict[str, Any]]:
        base_schema = await self.get_approved_schema(schema_id)
        if not base_schema:
            return []

        property_name = base_schema["property_name"]
        cursor = self.db.schemas.find(
            {"property_name": property_name, "removed_at": None}
        ).sort("version", 1)
        return [schema_document_with_work(doc) for doc in await cursor.to_list(length=100)]

    async def export_schema_json(self, schema_id: str) -> Optional[Dict[str, Any]]:
        schema = await self.get_approved_schema(schema_id)
        if not schema:
            return None

        json_schema = schema["schema_definition"]["json_schema"]

        await self._log_audit(
            user_id="system",
            action=AuditAction.SCHEMA_DOWNLOAD,
            target_id=schema_id,
            target_type="schema",
            details={},
        )

        return json_schema

    async def get_dashboard_stats(self) -> Dict[str, int]:
        total = await self.db.schema_proposals.count_documents({})
        pending = await self.db.schema_proposals.count_documents({"status": ProposalStatus.PENDING_APPROVAL.value})
        approved = await self.db.schemas.count_documents({"removed_at": None})
        rejected = await self.db.schema_proposals.count_documents({"status": ProposalStatus.REJECTED.value})

        return {
            "total_proposals": total,
            "pending_approvals": pending,
            "approved_schemas": approved,
            "rejected_proposals": rejected,
        }

    async def _log_audit(
        self,
        user_id: str,
        action: AuditAction,
        target_id: str,
        target_type: str,
        details: Dict[str, Any],
    ) -> None:
        audit_log = AuditLog(
            user_id=user_id,
            action=action,
            target_id=target_id,
            target_type=target_type,
            details=details,
        )
        await self.db.audit_logs.insert_one(audit_log.model_dump(by_alias=True, exclude={"id"}))


__all__ = ["SchemaService"]
