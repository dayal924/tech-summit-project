const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const { Resend } = require('resend');

// Initialize Resend with your API key from Netlify's environment variables
const resend = new Resend(process.env.RESEND_API_KEY);
const notificationEmail = process.env.NOTIFICATION_EMAIL;

exports.handler = async (event, context) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { name, email } = JSON.parse(event.body);

    // --- Send Notification Email to Organizer ---
    // This runs in the background. We don't wait for it to finish.
    if (notificationEmail && process.env.RESEND_API_KEY) {
        resend.emails.send({
            from: 'GTS Registration <onboarding@resend.dev>', // Resend's default "from" address
            to: notificationEmail, // Your personal email
            subject: 'New Registration for Gajapati Tech Summit!',
            html: `<p>A new student has registered for the summit:</p>
                   <p><strong>Name:</strong> ${name}</p>
                   <p><strong>Email:</strong> ${email}</p>`
        }).catch(emailError => {
            // Log the error but don't stop the PDF generation
            console.error("Failed to send notification email:", emailError);
        });
    }
    
    // --- Generate the PDF Ticket ---
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595, 842]); // A4 paper size
    const { width, height } = page.getSize();

    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const normalFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // Draw a dark background
    page.drawRectangle({
        x: 0,
        y: 0,
        width,
        height,
        color: rgb(0.058, 0.09, 0.164), // Dark blue-gray
    });

    // Draw a subtle border
    page.drawRectangle({
        x: 25,
        y: 25,
        width: width - 50,
        height: height - 50,
        borderColor: rgb(0.29, 0.27, 0.87), // Indigo
        borderWidth: 2,
    });

    // Add Title
    page.drawText('Gajapati Tech Summit 2025', {
      x: 70,
      y: height - 100,
      font,
      size: 36,
      color: rgb(0.52, 0.48, 0.94), // Indigo-400
    });

    page.drawText('ADMIT ONE - OFFICIAL TICKET', {
        x: 70,
        y: height - 140,
        font: normalFont,
        size: 14,
        color: rgb(1, 1, 1),
    });

    // Add Attendee Name
    page.drawText('Attendee:', {
        x: 70,
        y: height - 250,
        font: normalFont,
        size: 18,
        color: rgb(0.8, 0.8, 0.8),
    });
    page.drawText(name, {
        x: 70,
        y: height - 280,
        font,
        size: 28,
        color: rgb(1, 1, 1),
    });

    // Add Event Details
    page.drawText('Date: October 25, 2025', { x: 70, y: 200, font: normalFont, size: 14, color: rgb(1, 1, 1) });
    page.drawText('Venue: Centurion University Auditorium', { x: 70, y: 170, font: normalFont, size: 14, color: rgb(1, 1, 1) });
    page.drawText('Paralakhemundi, Odisha', { x: 70, y: 150, font: normalFont, size: 14, color: rgb(1, 1, 1) });
    
    // Add a "Thank You" message
    page.drawText('Thank you for registering. We look forward to seeing you!', {
        x: 70,
        y: 80,
        font: normalFont,
        size: 12,
        color: rgb(0.7, 0.7, 0.7),
    });

    // Convert the PDF document to bytes
    const pdfBytes = await pdfDoc.save();

    // Return the PDF to the browser
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/pdf',
      },
      body: Buffer.from(pdfBytes).toString('base64'),
      isBase64Encoded: true,
    };

  } catch (error) {
    console.error('PDF Generation Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to generate PDF.' }),
    };
  }
};