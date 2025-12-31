import { ScrapeTester } from './scrape-test.js';

async function testStorm() {
  const tester = new ScrapeTester();
  await tester.init();
  const result = await tester.testSite('Storm', 'https://www.stormlures.com/', []);
  console.log(JSON.stringify(result, null, 2));
  await tester.close();
}

testStorm().catch(console.error);