import { useState } from "react";
import { Button } from "../../../shared/components/ui/Button";
import { ConfirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { showToast } from "../../../shared/components/ui/Toast";
import { removeApprovedSchema } from "../models/client";
import type { ApprovedSchema } from "../models/types";

export function RemoveApprovedSchemaButton({
  schema,
  onRemoved,
}: {
  schema: ApprovedSchema;
  onRemoved: (schemaId: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [removing, setRemoving] = useState(false);

  const remove = async () => {
    setConfirming(false);
    setRemoving(true);
    try {
      await removeApprovedSchema(schema.id);
      onRemoved(schema.id);
      showToast("Approved schema removed", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to remove the schema", "error");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <Button variant="danger" size="sm" isLoading={removing} onClick={() => setConfirming(true)}>
        Remove
      </Button>
      <ConfirmDialog
        isOpen={confirming}
        title="Remove approved schema?"
        message={`“${schema.title}” will be removed from the approved list and will no longer be available to import.`}
        confirmText="Remove"
        onConfirm={() => void remove()}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}
