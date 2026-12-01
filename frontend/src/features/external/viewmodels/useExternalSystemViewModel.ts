import { useEffect, useState } from "react";
import { get } from "../../../shared/api/httpClient";

interface ExternalLink {
  system: "gym" | "auditorium" | "library";
  url: string;
}

export function useExternalSystemViewModel() {
  const [links, setLinks] = useState<ExternalLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    get<ExternalLink[]>("/api/v1/external")
      .then(setLinks)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);
  return { links, loading, error };
}

