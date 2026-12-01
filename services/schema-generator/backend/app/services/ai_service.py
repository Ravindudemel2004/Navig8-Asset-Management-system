import asyncio
import json
import logging
import uuid
from typing import Dict, Any, Optional
from app.providers import AIProviderFactory, AIProviderConfig, AIResponse
from app.config.settings import settings
from app.services.validation_service import (
    validate_and_enforce_schema,
    generate_json_schema,
    supported_work_suggestions,
)

logger = logging.getLogger(__name__)
AI_PROVIDER_TIMEOUT_SECONDS = 120


SYSTEM_PROMPT = """You are an expert property schema generator for industrial equipment and assets.

Given a property name (e.g., "Industrial Air Compressor", "Electric Motor", "Water Pump"), generate a comprehensive JSON schema that defines the structure for property records of that type.

The schema must include relevant attributes with appropriate data types, descriptions, validation constraints, and units where applicable.

Follow these rules strictly:
1. DO NOT include these four system-managed fields in the fields array:
   - property_id: string, system-managed unique identifier
   - name: string, the property name
   - location: string, the property location
   - supported_work: added automatically from the top-level supported_work list

2. Generate additional relevant fields based on the property type. For example:
   - Industrial Air Compressor: manufacturer, model, compressor_type, power_rating, pressure_capacity, air_flow_rate, voltage, serial_number, installation_date, maintenance_interval
   - Electric Motor: manufacturer, model, motor_type, power_rating, voltage, current, rpm, efficiency_class, frame_size, insulation_class
   - Water Pump: manufacturer, model, pump_type, flow_rate, head, power_rating, voltage, material, serial_number, installation_date

3. Use only these supported data types: string, integer, number, boolean, date, array, object

4. For each field, provide:
   - name: snake_case field name
   - type: one of the supported types
   - description: clear description of the field
   - required: boolean (only true if truly mandatory)
   - constraints: OBJECT with validation rules (NOT a string). Use these keys based on field type:
     - string: {"minLength": int, "maxLength": int, "pattern": "regex"}
     - integer/number: {"minimum": number, "maximum": number, "multipleOf": number}
     - array: {"minItems": int, "maxItems": int, "items": {...}}
     - object: {"properties": {...}, "required": [...]}
     - boolean/date: {} (empty object if no constraints)
   - unit: unit of measurement where applicable (e.g., "kW", "bar", "L/min", "V", "A", "RPM")
   - example: example value where helpful

5. Make fields required only when genuinely mandatory for the property type.
   In the top-level supported_work list, provide 3–8 short, concrete tasks users could search for
   to find this asset model. Use task phrases such as "drain standing water" or "test water flow",
   and avoid vague descriptions or capabilities the model does not support.

6. Return ONLY valid JSON matching this structure:
{
  "name": "Property Type Name",
  "description": "Description of what this schema represents",
  "supported_work": ["task phrase"],
  "fields": [
    {"name": "field_name", "type": "string", "description": "...", "required": true, "constraints": {"minLength": 1, "maxLength": 100}, "unit": null, "example": "..."}
  ]
}"""


class AIService:
    def __init__(self):
        self._provider = None
        self._config_cache: Optional[AIProviderConfig] = None

    def _get_provider(self, api_key: Optional[str] = None, model: Optional[str] = None):
        is_openrouter = settings.AI_PROVIDER.lower() == "openrouter"
        openrouter_key = settings.OPENROUTER_API_KEY if is_openrouter else None
        openrouter_model = settings.OPENROUTER_MODEL if is_openrouter else None
        resolved_api_key = api_key or settings.AI_API_KEY or openrouter_key or ""
        resolved_model = model or openrouter_model or settings.AI_MODEL

        if (
            self._provider is None
            or self._config_cache is None
            or self._config_cache.api_key != resolved_api_key
            or self._config_cache.model != resolved_model
        ):
            config = AIProviderConfig(
                provider=settings.AI_PROVIDER,
                api_key=resolved_api_key,
                model=resolved_model,
                base_url=settings.AI_BASE_URL,
            )
            self._provider = AIProviderFactory.create(config)
            self._config_cache = config
        return self._provider

    async def generate_schema(self, property_name: str, api_key: Optional[str] = None, model: Optional[str] = None) -> Dict[str, Any]:
        provider = self._get_provider(api_key, model)
        user_prompt = f"Generate a property schema for: {property_name}"

        try:
            async with asyncio.timeout(AI_PROVIDER_TIMEOUT_SECONDS):
                response = await provider.generate_json(
                    system_prompt=SYSTEM_PROMPT,
                    user_prompt=user_prompt,
                    temperature=0.1,
                )
        except Exception as e:
            logger.error(f"AI provider error: {type(e).__name__}: {str(e)}")
            raise

        try:
            schema_data = json.loads(response.content)
            logger.info(f"AI response parsed successfully, fields count: {len(schema_data.get('fields', []))}")
        except json.JSONDecodeError as e:
            logger.error(f"JSON decode error: {str(e)}, content: {response.content[:500]}")
            raise ValueError(f"AI returned invalid JSON: {str(e)}")

        schema_data["fields"] = schema_data.get("fields", [])

        # Log field constraints for debugging
        for i, field in enumerate(schema_data["fields"]):
            logger.info(f"Field {i}: name={field.get('name')}, type={field.get('type')}, constraints={field.get('constraints')}, constraints_type={type(field.get('constraints'))}")

        validation_result = validate_and_enforce_schema(schema_data)

        if not validation_result["valid"]:
            logger.error(f"Schema validation failed: {validation_result['errors']}")
            raise ValueError(f"Generated schema validation failed: {', '.join(validation_result['errors'])}")

        schema_data = validation_result["schema"]
        schema_data["json_schema"] = generate_json_schema(schema_data)

        return {
            "schema_definition": schema_data,
            "ai_provider": self._config_cache.provider,
            "ai_model": self._config_cache.model,
        }

    async def revise_schema(
        self,
        current_schema: Dict[str, Any],
        revision_instruction: str,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
    ) -> Dict[str, Any]:
        provider = self._get_provider(api_key, model)
        current_fields = current_schema.get("fields", [])
        fields_summary = "\n".join(
            f"  - {f['name']}: {f['type']} ({'required' if f.get('required') else 'optional'}) - {f.get('description', '')}"
            for f in current_fields
        )

        system_prompt = f"""You are revising an existing property schema based on user instructions.

Current schema fields:
{fields_summary}

Do not include property_id, name, location, or supported_work in the fields array.
Return a top-level supported_work list of concrete tasks, preserving relevant earlier suggestions:
{json.dumps(supported_work_suggestions(current_schema))}

Revision instruction: {revision_instruction}

Return the complete revised schema in the original JSON format. Do not return only the changes."""

        user_prompt = f"Revise the schema for: {current_schema.get('name', 'Property')}"

        async with asyncio.timeout(AI_PROVIDER_TIMEOUT_SECONDS):
            response = await provider.generate_json(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                temperature=0.1,
            )

        try:
            schema_data = json.loads(response.content)
        except json.JSONDecodeError as e:
            raise ValueError(f"AI returned invalid JSON: {str(e)}")

        schema_data["fields"] = schema_data.get("fields", [])
        if not supported_work_suggestions(schema_data):
            schema_data["supported_work"] = supported_work_suggestions(current_schema)
        validation_result = validate_and_enforce_schema(schema_data)

        if not validation_result["valid"]:
            raise ValueError(f"Revised schema validation failed: {', '.join(validation_result['errors'])}")

        schema_data = validation_result["schema"]
        schema_data["json_schema"] = generate_json_schema(schema_data)

        return {
            "schema_definition": schema_data,
            "ai_provider": self._config_cache.provider,
            "ai_model": self._config_cache.model,
        }

    async def validate_connection(self, api_key: Optional[str] = None, model: Optional[str] = None) -> bool:
        provider = self._get_provider(api_key, model)
        return await provider.validate_connection()


__all__ = ["AIService", "SYSTEM_PROMPT"]
