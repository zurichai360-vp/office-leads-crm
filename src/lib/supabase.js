import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://axlhlkezsbouypzqviec.supabase.co'
const supabaseAnonKey =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4bGhsa2V6c2JvdXlwenF2aWVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM5MTA2MDYsImV4cCI6MjA4OTQ4NjYwNn0.5kosK3EP8VBysUkjrSUbOcAG9xU3n-zxvICB_DifIWI'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
