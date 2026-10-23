export const databaseKeys: string[];
export function assertTestEnvironment(env?: NodeJS.ProcessEnv): string;
export function verifyTestDatabase(env?: NodeJS.ProcessEnv): Promise<void>;
