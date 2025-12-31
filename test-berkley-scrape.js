import { ScrapeTester } from './scrape-test.js';

async function testRapala() {
  const tester = new ScrapeTester();
  await tester.init();
  const result = await tester.testSite('Rapala', 'https://www.rapala.com/us/en/', []);
  console.log(JSON.stringify(result, null, 2));
  await tester.close();
}

testRapala().catch(console.error);