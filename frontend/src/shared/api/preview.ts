export const previewEnabled =
  import.meta.env.DEV &&
  !import.meta.env.VITE_API_BASE_URL &&
  import.meta.env.VITE_MOCK_API === "true";
