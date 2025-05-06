declare module 'bcrypt' {
  /**
   * Generate a salt
   * @param rounds The cost of processing the data, default 10
   */
  export function genSalt(rounds?: number): Promise<string>;
  
  /**
   * Hash a string
   * @param data The data to be hashed
   * @param saltOrRounds The salt to be used or the number of rounds
   */
  export function hash(data: string, saltOrRounds: string | number): Promise<string>;
  
  /**
   * Compare a string to a hash to see if they match
   * @param data The data to be compared
   * @param encrypted The hash to be compared to
   */
  export function compare(data: string, encrypted: string): Promise<boolean>;
}