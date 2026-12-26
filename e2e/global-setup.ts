import { readLocal, sql } from '../supabase/tests/local';

/** Finds the local Supabase once, and removes the test accounts when everything has run. */
export default function setup() {
  process.env.SBM_LOCAL = JSON.stringify(readLocal());
  return () => {
    sql("delete from auth.users where email like '%@example.test';");
  };
}
