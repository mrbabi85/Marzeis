/**
 * Adds the two starter Chai categories, "Chai blends" and "Chai gift sets".
 * Safe to run more than once: a category whose web address (slug) already exists is left alone.
 *
 *   npm run db:add-chai
 *
 * The database must know the chai department first, so run `npm run db:push` before this.
 * Reads DATABASE_URL from .env.local. It creates NO products — add the real chai range from
 * Console → Products; until one is live, the shop shows Chai as "coming soon".
 */
import { neon } from '@neondatabase/serverless'

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is not set. Run this from the project folder, where .env.local lives.')
  process.exit(1)
}
const sql = neon(url)

const CATEGORIES = [
  {
    name: 'Chai blends',
    slug: 'chai-blends',
    description: 'Spiced and loose-leaf chai blends, steeped slowly — for the hour before rest and the first quiet moment of the morning.',
    sortOrder: 1,
  },
  {
    name: 'Chai gift sets',
    slug: 'chai-gift-sets',
    description: 'Our chai blends, boxed for giving — wrapped with care and ready to share.',
    sortOrder: 2,
  },
]

const [{ departments }] = (await sql`select enum_range(null::department)::text[] as departments`) as { departments: string[] }[]
if (!departments.includes('chai')) {
  console.error('The database does not have the chai department yet. Run `npm run db:push` first, then run this again.')
  process.exit(1)
}

let added = 0
for (const c of CATEGORIES) {
  const inserted = await sql`
    insert into categories (name, slug, department, description, sort_order)
    values (${c.name}, ${c.slug}, 'chai', ${c.description}, ${c.sortOrder})
    on conflict (slug) do nothing
    returning id`
  if (inserted.length) {
    added++
    console.log(`  Added    ${c.name}  →  /shop/${c.slug}`)
    await sql`
      insert into activity (user_id, user_name, action, entity, entity_id, summary)
      values (null, 'Chai setup script', 'created', 'category', ${inserted[0].id}, ${`Added the chai category “${c.name}”`})`
    continue
  }
  const [existing] = await sql`select name, department from categories where slug = ${c.slug}`
  if (existing?.department === 'chai') console.log(`  Kept     ${existing.name}  →  /shop/${c.slug} (already there)`)
  else console.log(`  Skipped  ${c.name}: /shop/${c.slug} already belongs to the ${existing?.department} category “${existing?.name}”`)
}

console.log(`\n  ${added ? `${added} chai categor${added === 1 ? 'y' : 'ies'} added.` : 'Nothing to add — the chai categories were already there.'}`)
console.log('  Chai products: add them in Console → Products → New product → Department: Chai.\n')
