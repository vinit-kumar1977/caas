export const enumCheck = <T extends Record<string, string>>(
    enumObject: T
): string => {
    return Object.values(enumObject)
        .map(value => `'${value.replace(/'/g, "''")}'`)
        .join(", ");
};