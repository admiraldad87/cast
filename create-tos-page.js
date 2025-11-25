const fs = require('fs');
const path = require('path');
const { db } = require('./server/db');
const { cmsPages, cmsPagePermissions, cmsPageMetadata } = require('./shared/schema');

const tos = {
  title: "Terms of Service",
  slug: "tos",
  description: "Official Terms of Service for OurCasts - Where every cast tells a story",
  status: "published",
  isActive: true,
  pageBlocks: [
    {
      "id": "header-1",
      "type": "header",
      "data": {
        "text": "Terms of Service",
        "level": 1
      }
    },
    {
      "id": "paragraph-intro",
      "type": "paragraph",
      "data": {
        "text": "Welcome to OurCasts! These Terms of Service ('Terms') govern your use of the OurCasts website, mobile applications, and services (collectively, the 'Service'). Please read these Terms carefully before using our platform."
      }
    },
    {
      "id": "header-effective-date",
      "type": "header",
      "data": {
        "text": "Effective Date",
        "level": 3
      }
    },
    {
      "id": "paragraph-effective-date",
      "type": "paragraph",
      "data": {
        "text": "These Terms are effective as of May 7, 2025."
      }
    },
    {
      "id": "header-privacy",
      "type": "header",
      "data": {
        "text": "1. Privacy and Location Data",
        "level": 2
      }
    },
    {
      "id": "paragraph-privacy-intro",
      "type": "paragraph",
      "data": {
        "text": "At OurCasts, we prioritize your privacy, especially when it comes to location information. We understand that fishing spots are personal and often kept private, which is why we've built our platform with your privacy in mind."
      }
    },
    {
      "id": "paragraph-location-consent",
      "type": "paragraph",
      "data": {
        "text": "Your location data is never stored or shared without your explicit consent. When you choose to share creek reports or cast information, you control exactly what location information is included. We believe that protecting your fishing sanctuaries is essential to preserving the joy and peace that fishing brings."
      }
    },
    {
      "id": "callout-privacy",
      "type": "callout",
      "data": {
        "text": "Your fishing locations are your business. We will never track, store, or share your precise location without your explicit permission, and you can revoke this permission at any time.",
        "type": "info"
      }
    },
    {
      "id": "paragraph-privacy-policy",
      "type": "paragraph",
      "data": {
        "text": "For more details on how we collect, use, and protect your data, please refer to our Privacy Policy."
      }
    }
  ]
};

async function createTosPage() {
  try {
    console.log('Creating Terms of Service page...');
    
    // Check if ToS page already exists
    const existingPage = await db.query.cmsPages.findFirst({
      where: (cmsPages, { eq }) => eq(cmsPages.slug, 'tos')
    });
    
    if (existingPage) {
      console.log('Terms of Service page already exists with ID:', existingPage.id);
      return;
    }
    
    // Create the page in a transaction
    await db.transaction(async (tx) => {
      // Create the page
      const [page] = await tx.insert(cmsPages)
        .values({
          title: tos.title,
          slug: tos.slug,
          description: tos.description,
          isActive: tos.isActive,
          status: tos.status,
          pageBlocks: JSON.stringify(tos.pageBlocks),
          createdBy: 1, // Assume admin ID 1
          updatedBy: 1
        })
        .returning();
      
      console.log('Page created with ID:', page.id);
      
      // Create page permissions
      await tx.insert(cmsPagePermissions)
        .values({
          pageId: page.id,
          adminAccess: true,
          creatorAccess: true,
          userAccess: true,
          guestAccess: true
        });
      
      // Create page metadata
      await tx.insert(cmsPageMetadata)
        .values({
          pageId: page.id,
          metaTitle: "Terms of Service | OurCasts",
          metaDescription: "Official Terms of Service for OurCasts - the platform where every cast tells a story."
        });
      
      console.log('Terms of Service page created successfully!');
      console.log(`View page at: /p/${tos.slug}`);
    });
    
  } catch (error) {
    console.error('Error creating Terms of Service page:', error);
  }
}

if (require.main === module) {
  createTosPage().then(() => process.exit(0));
}

module.exports = { createTosPage };