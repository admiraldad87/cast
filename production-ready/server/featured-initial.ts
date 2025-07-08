
import { db } from '../db';
import { featuredCasts } from '../db/schema';

async function addInitialFeaturedCasts() {
  const castsToFeature = [
    { castId: 19, position: 1 }, // "3 Days, 4 Anglers, 21 Miles, 84 Fish. Little Miami river kayak trip"
    { castId: 8, position: 2 },  // "EVERY bait was working! DOZENS of smallmouth!"
    { castId: 24, position: 3 }, // "Solving Cicada 3301: Decoding the Internet's Greatest Mystery"
    { castId: 14, position: 4 }, // "Big Smallie on a fall wade......"
    { castId: 20, position: 5 }  // "Topwater Dinosaur Smallmouth in the cold"
  ];

  await db.insert(featuredCasts).values(castsToFeature);
}

addInitialFeaturedCasts()
  .then(() => console.log('Added initial featured casts'))
  .catch(console.error);
