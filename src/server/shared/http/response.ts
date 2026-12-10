import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "../errors/app-error";

export interface ErrorResponseBody {
  readonly message: string;
  readonly code: string;
  readonly details?: unknown;
}

export function jsonSuccess<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function handleApiError(error: unknown): NextResponse<ErrorResponseBody> {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        message: "Request validation failed",
        code: "VALIDATION_ERROR",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 422 },
    );
  }

  if (error instanceof AppError) {
    const body: ErrorResponseBody =
      error.details !== undefined
        ? {
            message: error.message,
            code: error.code,
            details: error.details,
          }
        : {
            message: error.message,
            code: error.code,
          };
    return NextResponse.json(body, { status: error.statusCode });
  }

  const message =
    error instanceof Error ? error.message : "Unexpected internal server error";

  return NextResponse.json(
    {
      message,
      code: "INTERNAL_SERVER_ERROR",
    },
    { status: 500 },
  );
}
