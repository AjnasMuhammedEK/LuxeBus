export interface ISeatLockResult {
  success: boolean;
  message: string;
  statusCode: number;
  lockedSeatIds?: string[];
  expiresIn?: number;
}

export interface ISeatLockService {
  lockSeats(
    tripId: string,
    userId: string,
    seatIds: string[],
  ): Promise<ISeatLockResult>;

  releaseSeats(
    tripId: string,
    userId: string,
    seatIds: string[],
  ): Promise<ISeatLockResult>;

  verifySeatLocks(
  tripId: string,
  userId: string,
  seatIds: string[],
): Promise<boolean>;
}