/** Shared generic error body for API routes. Details are logged server-side only. */
export const API_ERROR_BODY = {
	status: "error",
	message: "Internal server error",
} as const;
