#!/usr/bin/env node
import pkg from 'pg';
const { Client } = pkg;
const fetch = globalThis.fetch;

const STATE_FIPS = {
  AL: '01', AK: '02', AZ: '04', AR: '05', CA: '06', CO: '08', CT: '09', DE: '10', DC: '11', FL: '12',
  GA: '13', HI: '15', ID: '16', IL: '17', IN: '18', IA: '19', KS: '20', KY: '21', LA: '22', ME: '23',
  MD: '24', MA: '25', MI: '26', MN: '27', MS: '28', MO: '29', MT: '30', NE: '31', NV: '32', NH: '33',
  NJ: '34', NM: '35', NY: '36', NC: '37', ND: '38', OH: '39', OK: '40', OR: '41', PA: '42', RI: '44',
  SC: '45', SD: '46', TN: '47', TX: '48', UT: '49', VT: '50', VA: '51', WA: '53', WV: '54', WI: '55',
  WY: '56'
};

function normalizeCountyName(name) {
  if (!name) return null;
  return name.replace(/\bCounty\b/gi, '').replace(/\s+/, ' ').trim().toLowerCase();
}

async function getCountyMapForState(stateCode) {
  const stateFips = STATE_FIPS[stateCode.toUpperCase()];
  if (!stateFips) return null;
  const url = `https://api.census.gov/data/2019/pep/population?get=NAME&for=county:*&in=state:${stateFips}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Census API error: ${res.status}`);
  const json = await res.json();
  // json[0] is header
  const rows = json.slice(1);
  const map = {}; // normalized county name -> county fips (3-digit)
  for (const row of rows) {
    const name = row[0]; // e.g. "Autauga County, Alabama"
    const countyFips = row[2];
    const countyOnly = name.split(',')[0];
    const norm = normalizeCountyName(countyOnly);
    map[norm] = countyFips;
  }
  return { stateFips, map };
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL || 'postgres://ourcasts:QWasZX123!@127.0.0.1:5432/ourcasts_restore';
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();

  // Ensure column exists
  try {
    await client.query(`ALTER TABLE creeks ADD COLUMN IF NOT EXISTS county_id varchar(6);`);
  } catch (e) {
    console.error('Failed to ensure county_id column:', e.message);
  }

  const res = await client.query(`SELECT id, name, state_code, county_name, usgs_id, county_id FROM creeks WHERE county_id IS NULL OR county_id = '' LIMIT 1000`);
  console.log(`Found ${res.rows.length} creeks missing county_id (checking up to 1000).`);

  const stateCache = {};
  let updated = 0;
  for (const row of res.rows) {
    const { id, name, state_code, county_name } = row;
    if (!state_code) continue;
    let countyFips = null;
    const state = state_code.toUpperCase();
    if (!stateCache[state]) {
      try {
        const info = await getCountyMapForState(state);
        if (info) stateCache[state] = info;
        else stateCache[state] = { stateFips: null, map: {} };
      } catch (err) {
        console.error(`Failed to fetch county list for state ${state}:`, err.message);
        stateCache[state] = { stateFips: null, map: {} };
      }
    }
    const { stateFips, map } = stateCache[state];
    if (county_name) {
      const norm = normalizeCountyName(county_name);
      if (map[norm]) {
        countyFips = stateFips + map[norm];
      } else {
        // try partial matches
        const keys = Object.keys(map);
        const found = keys.find(k => k.startsWith(norm) || norm.startsWith(k) || k.includes(norm) || norm.includes(k));
        if (found) countyFips = stateFips + map[found];
      }
    }

    if (!countyFips) {
      // fallback: try Nominatim lookup by creek name + state
      try {
        const q = encodeURIComponent(`${name}, ${state}, USA`);
        const nomUrl = `https://nominatim.openstreetmap.org/search.php?q=${q}&format=jsonv2&addressdetails=1&limit=1`;
        const r = await fetch(nomUrl, { headers: { 'User-Agent': 'ourcasts-fill-county-codes/1.0 (contact@ourcasts.local)' } });
        if (r.ok) {
          const j = await r.json();
          if (j && j[0] && j[0].address && j[0].address.county) {
            const norm = normalizeCountyName(j[0].address.county);
            if (map[norm]) countyFips = stateFips + map[norm];
          }
        }
      } catch (err) {
        // ignore nominatim errors
      }
    }

    if (countyFips) {
      try {
        await client.query('UPDATE creeks SET county_id = $1 WHERE id = $2', [countyFips, id]);
        updated++;
        console.log(`Updated creek id=${id} -> county_id=${countyFips}`);
      } catch (err) {
        console.error('Update failed for id', id, err.message);
      }
    } else {
      console.log(`Could not determine county for creek id=${id}, county_name='${county_name}', state='${state_code}'`);
    }
  }

  console.log(`Done. Updated ${updated} rows.`);
  await client.end();
}

main().catch(err => { console.error(err); process.exit(1); });
