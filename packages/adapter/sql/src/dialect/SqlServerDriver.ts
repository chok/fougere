import { MssqlDialect, type DatabaseConnection, type Driver } from 'kysely';

/** SQL Server ends the transaction it picks in a deadlock itself, so there is none left to roll back. */
export class SqlServerDriver extends MssqlDialect {
  /** What it answers to a `ROLLBACK` with no transaction open. */
  private static readonly NO_TRANSACTION = 3903;

  override createDriver(): Driver {
    const driver = super.createDriver();
    const rollback = driver.rollbackTransaction.bind(driver);

    return Object.assign(driver, {
      rollbackTransaction: async (connection: DatabaseConnection) => {
        try {
          await rollback(connection);
        } catch (error) {
          if (
            (error as { number?: number } | null)?.number !==
            SqlServerDriver.NO_TRANSACTION
          )
            throw error;
        }
      },
    });
  }
}
