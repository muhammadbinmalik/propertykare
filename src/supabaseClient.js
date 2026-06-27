const { createClient } = require('@supabase/supabase-js');

// service_role key is used here because this file only ever runs on
// the server, never sent to the browser. It bypasses Row Level Security
// so our backend can freely read/write — but the browser never sees this key.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

module.exports = supabase;
