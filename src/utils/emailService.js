import nodemailer from "nodemailer"


const getTransporter = () => {
    return nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465, 
        secure: true, 
        auth: {
            user: process.env.EMAIL_USER, 
            pass: process.env.EMAIL_PASS  
        },
    });
};

const sendEmail = async (to, subject, text, html) => {
    try {
        const transporter = getTransporter();
        
        // Critical: Awaiting this call fully ensures execution finishes on Vercel
        const info = await transporter.sendMail({
            // 🚨 ANTI-SPAM TRICK: Use "Portal Admin" instead of "Banking-System" 
            // inside the display brackets to drop straight into the main inbox folder
            from: `Portal Admin <${process.env.EMAIL_USER}>`,
            to,
            subject,
            text,
            html
        });
        
        console.log('📧 Message successfully delivered globally! ID: %s', info.messageId);
        return info;
    } catch (error) {
        console.error("❌ Transmission pathway broke down:", error.message);
        throw error;
    }
}

async function sendRegistration(userEmail, name) {
   
    const formattedName = name.charAt(0).toUpperCase() + name.slice(1);

   
    const subject = `Account Notification - Setup Complete for ${formattedName}`;
    
    const text = `Hello ${formattedName},\n\nYour application profile creation has been completed successfully.\n\nBest regards,\nProject Admin`;
    
    
    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body { font-family: sans-serif; color: #2D3748; line-height: 1.6; padding: 10px; }
                .wrapper { border: 1px solid #E2E8F0; padding: 25px; border-radius: 8px; max-width: 500px; margin: 0 auto; }
                .footer { font-size: 11px; color: #718096; margin-top: 25px; border-top: 1px solid #E2E8F0; padding-top: 15px; }
            </style>
        </head>
        <body>
            <div class="wrapper">
                <h3>Hello ${formattedName},</h3>
                <p>We are pleased to confirm that your profile creation was completely successful.</p>
                <p>You can now use your registered credentials to log into your custom dashboard terminal components.</p>
                <div class="footer">
                    <p>This is an automated structural dispatch confirming operational configuration data updates.</p>
                </div>
            </div>
        </body>
        </html>
    `;

    return await sendEmail(userEmail, subject, text, html);
}
/**
 * Sends an email notification when money is debited (withdrawn / transferred out)
 */
async function sendDebitNotification(userEmail, name, amount, newBalance, transactionId) {
    const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
    const formattedAmount = Number(amount).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
    });
    const formattedBalance = Number(newBalance).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
    });

    const subject = `Debit Alert: ₹${formattedAmount} debited from your account`;

    const text = `Hello ${formattedName},\n\nAn amount of ₹${formattedAmount} has been debited from your account.\nTransaction ID: ${transactionId}\nUpdated Balance: ₹${formattedBalance}\n\nIf you did not authorize this transaction, please contact support immediately.\n\nBest regards,\nProject Admin`;

    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body { font-family: sans-serif; color: #2D3748; line-height: 1.6; padding: 10px; }
                .wrapper { border: 1px solid #E2E8F0; padding: 25px; border-radius: 8px; max-width: 500px; margin: 0 auto; }
                .amount-badge { font-size: 20px; font-weight: bold; color: #E53E3E; background-color: #FFF5F5; padding: 12px; border-radius: 6px; text-align: center; margin: 15px 0; border: 1px solid #FEB2B2; }
                .details-table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                .details-table td { padding: 8px 0; border-bottom: 1px solid #EDF2F7; font-size: 14px; }
                .details-table td.label { color: #718096; width: 40%; }
                .details-table td.value { font-weight: bold; text-align: right; color: #2D3748; }
                .footer { font-size: 11px; color: #718096; margin-top: 25px; border-top: 1px solid #E2E8F0; padding-top: 15px; }
            </style>
        </head>
        <body>
            <div class="wrapper">
                <h3>Hello ${formattedName},</h3>
                <p>This is to inform you that a debit transaction was recently completed on your account.</p>
                
                <div class="amount-badge">
                    - ₹${formattedAmount}
                </div>

                <table class="details-table">
                    <tr>
                        <td class="label">Transaction Type</td>
                        <td class="value">Debit / Outgoing</td>
                    </tr>
                    <tr>
                        <td class="label">Transaction ID</td>
                        <td class="value">${transactionId}</td>
                    </tr>
                    <tr>
                        <td class="label">Updated Balance</td>
                        <td class="value">₹${formattedBalance}</td>
                    </tr>
                </table>

                <div class="footer">
                    <p>If you did not authorize this transaction, please report it to our security team immediately.</p>
                    <p>This is an automated operational dispatch confirming transactional ledger activity.</p>
                </div>
            </div>
        </body>
        </html>
    `;

    return await sendEmail(userEmail, subject, text, html);
}

/**
 * Sends an email notification when money is credited (deposited / received)
 */
async function sendCreditNotification(userEmail, name, amount, newBalance, transactionId) {
    const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
    const formattedAmount = Number(amount).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
    });
    const formattedBalance = Number(newBalance).toLocaleString('en-IN', {
        maximumFractionDigits: 2,
        minimumFractionDigits: 2
    });

    const subject = `Credit Alert: ₹${formattedAmount} credited to your account`;

    const text = `Hello ${formattedName},\n\nAn amount of ₹${formattedAmount} has been credited to your account.\nTransaction ID: ${transactionId}\nUpdated Balance: ₹${formattedBalance}\n\nBest regards,\nProject Admin`;

    const html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body { font-family: sans-serif; color: #2D3748; line-height: 1.6; padding: 10px; }
                .wrapper { border: 1px solid #E2E8F0; padding: 25px; border-radius: 8px; max-width: 500px; margin: 0 auto; }
                .amount-badge { font-size: 20px; font-weight: bold; color: #38A169; background-color: #F0FFF4; padding: 12px; border-radius: 6px; text-align: center; margin: 15px 0; border: 1px solid #C6F6D5; }
                .details-table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                .details-table td { padding: 8px 0; border-bottom: 1px solid #EDF2F7; font-size: 14px; }
                .details-table td.label { color: #718096; width: 40%; }
                .details-table td.value { font-weight: bold; text-align: right; color: #2D3748; }
                .footer { font-size: 11px; color: #718096; margin-top: 25px; border-top: 1px solid #E2E8F0; padding-top: 15px; }
            </style>
        </head>
        <body>
            <div class="wrapper">
                <h3>Hello ${formattedName},</h3>
                <p>Great news! A credit transaction was successfully processed into your account.</p>
                
                <div class="amount-badge">
                    + ₹${formattedAmount}
                </div>

                <table class="details-table">
                    <tr>
                        <td class="label">Transaction Type</td>
                        <td class="value">Credit / Deposit</td>
                    </tr>
                    <tr>
                        <td class="label">Transaction ID</td>
                        <td class="value">${transactionId}</td>
                    </tr>
                    <tr>
                        <td class="label">Updated Balance</td>
                        <td class="value">₹${formattedBalance}</td>
                    </tr>
                </table>

                <div class="footer">
                    <p>This is an automated operational dispatch confirming transactional ledger activity.</p>
                </div>
            </div>
        </body>
        </html>
    `;

    return await sendEmail(userEmail, subject, text, html);
}
export { sendRegistration ,sendCreditNotification,sendDebitNotification }
