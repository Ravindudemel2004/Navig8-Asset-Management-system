export type AppError = {
  code: string;
  message: string;
  details: unknown | null;
};

export type ApiError = {
  code: string;
  message: string;
  details: unknown | null;
};
