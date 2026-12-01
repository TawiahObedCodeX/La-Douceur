import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { firstZodError } from "@/lib/validation";

function errorCode(error: unknown) {
  if (error && typeof error === "object" && "code" in error) {
    return (error as { code?: unknown }).code;
  }
  return undefined;
}

function sqlState(error: unknown) {
  if (error && typeof error === "object" && "sqlState" in error) {
    return (error as { sqlState?: unknown }).sqlState;
  }
  return undefined;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 400,
    public code = "BAD_REQUEST",
  ) {
    super(message);
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = "Authentication required.") {
    super(message, 401, "UNAUTHORIZED");
  }
}

export class ForbiddenError extends ApiError {
  constructor(message = "You do not have permission to perform this action.") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends ApiError {
  constructor(message = "Resource not found.") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends ApiError {
  constructor(message = "The request conflicts with current state.") {
    super(message, 409, "CONFLICT");
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { ok: false, error: { message: error.message, code: error.code } },
      { status: error.status },
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      { ok: false, error: { message: firstZodError(error), code: "VALIDATION_ERROR" } },
      { status: 400 },
    );
  }
  if (sqlState(error) === "23505") {
    return NextResponse.json(
      { ok: false, error: { message: "A record with this value already exists.", code: "DUPLICATE" } },
      { status: 409 },
    );
  }
  if (errorCode(error) === "RUNTIME.NO_ROWS") {
    return NextResponse.json(
      { ok: false, error: { message: "Resource not found.", code: "NOT_FOUND" } },
      { status: 404 },
    );
  }
  console.error("Unhandled API error:", error);
  return NextResponse.json(
    { ok: false, error: { message: "Something went wrong. Please try again.", code: "INTERNAL" } },
    { status: 500 },
  );
}

export async function parseJson(request: Request) {
  try {
    return await request.json();
  } catch {
    throw new ApiError("Invalid JSON body.", 400, "INVALID_JSON");
  }
}
