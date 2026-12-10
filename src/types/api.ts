export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface DailyQuote {
  readonly id: number;
  quote: string;
  author: string;
}
