import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://ysldlfsjhimmbupowspz.supabase.co'
const SUPABASE_KEY = process.env.ACCESS_KEY || ''

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_KEY)

export default supabaseAdmin