/** The engines this adapter speaks, and the names an entity addresses a column type by. */
export const DIALECTS = ['sqlite', 'pg', 'mysql', 'mssql'] as const;

export type DialectName = (typeof DIALECTS)[number];
