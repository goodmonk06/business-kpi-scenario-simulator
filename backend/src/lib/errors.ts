/**
 * Centralized error handling
 */

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational: boolean = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, `${resource} not found`);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, message);
  }
}

export class DatabaseError extends AppError {
  constructor(message: string) {
    super(500, `Database error: ${message}`);
  }
}

export class SimulationError extends AppError {
  constructor(message: string) {
    super(422, `Simulation error: ${message}`);
  }
}
