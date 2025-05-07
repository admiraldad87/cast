# How to Import the Terms of Service Page

Since the automatic import script requires administrative permissions, here's a step-by-step guide on how to manually import the Terms of Service page through the admin CMS interface.

## Prerequisites

- Admin access to the OurCasts platform
- The Terms of Service JSON template

## Steps

1. **Log in to your OurCasts account** with administrator privileges

2. **Navigate to the CMS section**
   - Go to the Admin dashboard
   - Find and click on "Content Management" or "CMS" in the admin navigation menu

3. **Create a new page**
   - Click the "Create New Page" or "+" button
   - On the creation form, enter the following basic information:
     - Title: "Terms of Service"
     - Slug: "tos"
     - Description: "Official Terms of Service for OurCasts - Where every cast tells a story"
     - Status: Published
     - Make sure "Is Active" is checked

4. **Add the page content using the block editor**
   - Depending on your CMS interface, there are two ways to add the content:
   
   **Option 1: If your CMS supports JSON import:**
   - Look for an "Import" or "Import JSON" button in the block editor
   - Copy the entire content of the `tos-template.json` file
   - Paste it into the import dialog and confirm

   **Option 2: If you need to use the visual editor:**
   - Use the block editor to add each section by clicking the "+" button:
     - Add "Heading" blocks for the main title and each section heading
     - Add "Paragraph" blocks for the text content
     - Add "List" blocks for the bulleted lists
     - Add "Callout" blocks for the highlighted information
   - Follow the structure provided in the tos-template.json file
   - Remember that "Terms of Service" should be an H1 heading, while section titles should be H2

5. **Set page permissions**
   - Under the permissions section, ensure:
     - Admin Access: Checked
     - Creator Access: Checked
     - User Access: Checked
     - Guest Access: Checked (to allow all visitors to view the ToS)

6. **Add metadata (optional)**
   - Meta title: "Terms of Service | OurCasts"
   - Meta description: "Official Terms of Service for OurCasts - the platform where every cast tells a story."

7. **Save and publish the page**
   - Click "Save" or "Publish" to make the page live
   - The page should now be accessible at `/p/tos`

8. **Verify the page**
   - Visit `/p/tos` to make sure the Terms of Service page displays correctly
   - Check that all formatting, headings, and callouts appear as expected

## Link the Terms of Service

Once the page is created, make sure to link to it from appropriate locations:

1. Add a link in the website footer
2. Include a reference to it during the user registration process:
   - In the registration form, add text like: "By clicking Register, you agree to our [Terms of Service](/p/tos)"
   - Make "Terms of Service" a clickable link to `/p/tos`
3. Link to it from your Privacy Policy page
4. Add it to the main navigation footer menu

## Notes

The Terms of Service emphasizes that user location data is:
- Never stored without explicit consent
- Under the user's control for sharing
- Protected for privacy and fishing spot security
- Can be revoked at any time