/**
 * Creates the building apps that do not exist yet.
 * An app is skipped when a building app with the same packageName or name already exists,
 * so apps renamed or edited from the admin are left untouched.
 */
export declare function createDefaultBuildingApps(): Promise<any[]>;
