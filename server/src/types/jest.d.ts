// Jest type declarations for TypeScript
declare global {
  namespace jest {
    interface Mock<T = any, Y extends any[] = any> {
      mockResolvedValue: (value: T) => Mock<T, Y>;
      mockRejectedValue: (value: any) => Mock<T, Y>;
      mockResolvedValueOnce: (value: T) => Mock<T, Y>;
      mockRejectedValueOnce: (value: any) => Mock<T, Y>;
    }
  }

  var jest: {
    fn: <T = any, Y extends any[] = any>() => jest.Mock<T, Y>;
    mock: (moduleName: string, factory?: () => any) => void;
    clearAllMocks: () => void;
    Mock: any;
  };

  var describe: (name: string, fn: () => void) => void;
  var it: (name: string, fn: () => void | Promise<void>) => void;
  var beforeEach: (fn: () => void) => void;
  var afterEach: (fn: () => void) => void;
  var expect: {
    (actual: any): {
      toBe: (expected: any) => void;
      toEqual: (expected: any) => void;
      toBeNull: () => void;
      toBeUndefined: () => void;
      toBeDefined: () => void;
      toBeTruthy: () => void;
      toBeFalsy: () => void;
      toHaveLength: (length: number) => void;
      toContain: (item: any) => void;
      toThrow: (error?: string | Error | typeof Error) => void;
      toHaveBeenCalled: () => void;
      toHaveBeenCalledWith: (...args: any[]) => void;
      toBeGreaterThan: (value: number) => void;
      toBeLessThanOrEqual: (value: number) => void;
      resolves: {
        toBe: (expected: any) => Promise<void>;
        toBeUndefined: () => Promise<void>;
      };
      rejects: {
        toThrow: (error?: string | Error | typeof Error) => Promise<void>;
      };
      not: {
        toBe: (expected: any) => void;
        toBeNull: () => void;
        toThrow: () => void;
        toHaveProperty: (property: string) => void;
      };
    };
    stringContaining: (str: string) => any;
    arrayContaining: (arr: any[]) => any;
  };
}

// Type alias for easier casting
type MockFunction = jest.Mock<any, any>;

export {};