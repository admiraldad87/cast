import { promises as fs } from 'fs';

async function fixPrepareDeployment() {
  try {
    console.log('Reading prepare-deployment.js...');
    const deployFile = await fs.readFile('prepare-deployment.js', 'utf8');
    
    // Create a new more reliable fix approach
    // First, find where the serverMainFile variable starts and ends
    const startPattern = '    // Create a proper server entry point with authentication support\n    const serverMainFile = `';
    const endPattern = '`;';
    
    const startIndex = deployFile.indexOf(startPattern);
    if (startIndex === -1) {
      throw new Error('Could not find the start of serverMainFile declaration');
    }
    
    const contentStartIndex = startIndex + startPattern.length;
    const endIndex = deployFile.indexOf(endPattern, contentStartIndex);
    if (endIndex === -1) {
      throw new Error('Could not find the end of serverMainFile declaration');
    }
    
    // Extract the template literal content
    const serverMainContent = deployFile.substring(contentStartIndex, endIndex);
    
    // Convert the template literal to a string concatenation
    // We'll properly escape quotes and add line breaks
    const convertedContent = serverMainContent
      .split('\n')
      .map(line => {
        // Escape quotes and backslashes
        const escapedLine = line
          .replace(/\\/g, '\\\\')
          .replace(/"/g, '\\"');
        
        return `"${escapedLine}\\n" +`;
      })
      .join('\n');
    
    // Create the new variable declaration
    const newServerMainFile = 
      '    // Create a proper server entry point with authentication support\n' +
      '    const serverMainFile = ' + 
      convertedContent.slice(0, -2) + ';'; // Remove the last '\\n" +'
    
    // Replace the original declaration with the new one in the file
    const fixedContent = deployFile.substring(0, startIndex) + 
                         newServerMainFile + 
                         deployFile.substring(endIndex + endPattern.length);
    
    console.log('Writing fixed file...');
    await fs.writeFile('prepare-deployment-fixed.js', fixedContent);
    console.log('✅ File has been fixed: prepare-deployment-fixed.js');
  } catch (error) {
    console.error('❌ Error fixing prepare-deployment.js:', error);
  }
}

fixPrepareDeployment();