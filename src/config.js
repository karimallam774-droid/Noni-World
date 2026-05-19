window.NONI_CONFIG = {
  supabaseUrl: "https://qkauchlfbvqhakrxoxej.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFrYXVjaGxmYnZxaGFrcnhveGVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxNzgyMTIsImV4cCI6MjA5NDc1NDIxMn0.A-nZy_3NXIXaaMCLyXvX3MNe3uvD47dsTR-9DlK_5N4",
  functionsBaseUrl: "https://qkauchlfbvqhakrxoxej.supabase.co/functions/v1",
  mode: "hybrid", // hybrid = works locally/demo + connects to Supabase functions when deployed
  demoUsers: [
    { username: "admin", password: "admin123", role: "admin", name: "Noni Admin" },
    { username: "designer", password: "designer123", role: "designer", name: "Noni Designer" }
  ]
};
