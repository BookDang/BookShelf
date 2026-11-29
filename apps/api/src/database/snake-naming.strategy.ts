import { DefaultNamingStrategy, type Table, type View } from "typeorm";

// Turns camelCase property names into snake_case column names and gives
// constraints the prefixes of coding conventions section 7 and
// docs/architecture/database.md (DB8, DB9)
export class SnakeNamingStrategy extends DefaultNamingStrategy {
  // Table names must be given in @Entity("..."): pluralising automatically
  // would get words like "copy" wrong
  override tableName(targetName: string, userSpecifiedName: string | undefined): string {
    if (!userSpecifiedName) {
      throw new Error(`Name the table of ${targetName}, e.g. @Entity("<plural_snake_case>")`);
    }
    return userSpecifiedName;
  }

  override columnName(
    propertyName: string,
    customName: string | undefined,
    embeddedPrefixes: string[],
  ): string {
    return customName ?? toSnakeCase([...embeddedPrefixes, propertyName].join("_"));
  }

  // changedByAccount + id -> changed_by_account_id (DB8)
  override joinColumnName(relationName: string, referencedColumnName: string): string {
    return toSnakeCase(`${relationName}_${referencedColumnName}`);
  }

  // Many-to-many join tables are named <table-1>_<table-2> in alphabetical order
  override joinTableName(firstTableName: string, secondTableName: string): string {
    return [firstTableName, secondTableName].sort().join("_");
  }

  // Join table columns are <table-singular>_id, which cannot be derived from
  // plural table names ("categories"), so @JoinTable must name them
  override joinTableColumnName(tableName: string): string {
    throw new Error(
      `Name the join table columns for ${tableName}, e.g. @JoinTable({ joinColumn: { name: "title_id" }, inverseJoinColumn: { name: "author_id" } })`,
    );
  }

  override joinTableInverseColumnName(tableName: string): string {
    return this.joinTableColumnName(tableName);
  }

  override primaryKeyName(tableOrName: Table | string): string {
    return `pk_${getTableName(tableOrName)}`;
  }

  override uniqueConstraintName(tableOrName: Table | string, columnNames: string[]): string {
    return `uq_${getTableName(tableOrName)}_${columnNames.join("_")}`;
  }

  override relationConstraintName(tableOrName: Table | string, columnNames: string[]): string {
    return `uq_${getTableName(tableOrName)}_${columnNames.join("_")}`;
  }

  override foreignKeyName(tableOrName: Table | string, columnNames: string[]): string {
    return `fk_${getTableName(tableOrName)}_${columnNames.join("_")}`;
  }

  // Unique and partial indexes carry a meaningful name given in @Index("uq_...")
  override indexName(tableOrName: Table | View | string, columnNames: string[]): string {
    return `idx_${getTableName(tableOrName)}_${columnNames.join("_")}`;
  }

  // A CHECK expression has no readable default name, so one must be given
  override checkConstraintName(tableOrName: Table | string, expression: string): string {
    throw new Error(
      `Name the CHECK constraint on ${getTableName(tableOrName)} (${expression}), e.g. @Check("ck_<table>_<meaning>", ...)`,
    );
  }

  override exclusionConstraintName(tableOrName: Table | string, expression: string): string {
    throw new Error(
      `Name the exclusion constraint on ${getTableName(tableOrName)} (${expression}) explicitly`,
    );
  }
}

export function toSnakeCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1_$2")
    .toLowerCase();
}

function getTableName(tableOrName: Table | View | string): string {
  const name = typeof tableOrName === "string" ? tableOrName : tableOrName.name;
  // Drop the schema prefix ("public.accounts")
  return name.slice(name.lastIndexOf(".") + 1);
}
