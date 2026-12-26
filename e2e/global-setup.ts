import { sql } from '../server/tests/local';

/** Removes the test accounts when everything has run. */
export default () => async () => {
  await sql("delete from private.accounts where email like '%@example.test'");
};
