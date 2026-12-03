// The anon key is meant to ship in client code; row level security is what
// protects the data, so keep RLS enabled on every table.
export const environment = {
  supabaseUrl: 'https://vgdgkfgkxxoyeygdviho.supabase.co',
  supabaseAnonKey: 'sb_publishable_91eK3O-DOrf2rCzgpffN3A_3zKCozAC',
};
