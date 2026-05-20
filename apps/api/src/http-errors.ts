import type { Response } from "express";

export type HttpError = {
  status: number;
  code: string;
  message: string;
};

export function createHttpError(status: number, code: string, message: string): HttpError {
  return { status, code, message };
}

export function sendHttpError(response: Response, error: HttpError) {
  return response.status(error.status).json({
    error: {
      code: error.code,
      message: error.message
    }
  });
}
