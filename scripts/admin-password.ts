/**
 * Sets a new random password for a console account and prints it once.
 * Use it when nobody can sign in (the Team page needs an admin to be signed in).
 *
 *   npm run admin:password                      # admin@marzeis.com
 *   npm run admin:password -- someone@marzeis.com
 *
 * Reads DATABASE_URL from .env.local. The old password stops working immediately.
 */
import { randomInt } from 'node:crypto'
import { neon } from '@neondatabase/serverless'
import bcrypt from 'bcryptjs'

const email = (process.argv[2] ?? 'admin@marzeis.com').trim().toLowerCase()
const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is not set. Run this from the project folder, where .env.local lives.')
  process.exit(1)
}
const sql = neon(url)

// No look-alike characters (0/O, 1/l/I), so it can be read out or typed from a phone.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
const group = () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join('')
const password = `Mz-${group()}-${group()}-${group()}`

const rows = await sql`
  update users set password_hash = ${await bcrypt.hash(password, 11)}, updated_at = now()
  where lower(email) = ${email}
  returning id, name, role, active`
const user = rows[0]
if (!user) {
  console.error(`No console account uses ${email}.`)
  process.exit(1)
}

const [stored] = await sql`select password_hash from users where id = ${user.id}`
if (!(await bcrypt.compare(password, stored.password_hash))) {
  console.error('The new password did not verify. Nothing was printed; run the script again.')
  process.exit(1)
}

await sql`
  insert into activity (user_id, user_name, action, entity, entity_id, summary)
  values (${user.id}, 'Password script', 'updated', 'user', ${user.id}, ${`Reset the password for ${email}`})`

console.log(`\n  Console:   /admin/login`)
console.log(`  Email:     ${email}  (${user.role}${user.active ? '' : ', DISABLED: enable it from the Team page'})`)
console.log(`  Password:  ${password}\n`)
console.log('  Change it after signing in: Console → Account.\n')
