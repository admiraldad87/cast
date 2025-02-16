import { createPermissionInteractive } from './create-permission';

// Run the interactive permission creation tool
async function main() {
  try {
    console.log('\nStarting permission creation process...\n');
    await createPermissionInteractive();
    console.log('\n✅ Permission creation completed successfully!\n');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error creating permission:', error.message);
    process.exit(1);
  }
}

main();