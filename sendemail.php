<?php
/**
 * Evolutics International Pvt. Ltd. - Website Enquiry Mailer (PHPMailer)
 *
 * Uses the official PHPMailer library located in ./PHPMailer/src/.
 * Handles all enquiry forms across the site:
 * - Home Quick Quote (index.html)
 * - Request a Quote page (request-quote.html)
 * - Contact Us page (contact.html)
 * - Get a Quote popup modal (#schedule-box on all pages)
 *
 * Note: GitHub Pages only hosts static files. Deploy this site on a PHP-enabled
 * server; enquiries are sent directly to info@evolutics.in via PHP mail() (no SMTP).
 */

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;

require __DIR__ . '/PHPMailer/src/Exception.php';
require __DIR__ . '/PHPMailer/src/PHPMailer.php';
require __DIR__ . '/PHPMailer/src/SMTP.php';

// -----------------------------------------------------------------------------
// Mail Configuration (Direct PHP mail() to info@evolutics.in — no SMTP)
// -----------------------------------------------------------------------------
$config = [
    'smtp_enabled' => false,                   // Disabled: sends directly via PHP mail()
    'smtp_host'    => 'smtp.example.com',      // e.g. smtp.gmail.com, smtp.zoho.in, mail.evolutics.in
    'smtp_port'    => 587,                     // 587 (tls/STARTTLS), 465 (ssl), or 25 (none)
    'smtp_secure'  => 'tls',                   // 'tls', 'ssl', or ''
    'smtp_auth'    => true,                    // true for SMTP username/password auth
    'smtp_user'    => 'no-reply@example.com',  // Dummy SMTP username
    'smtp_pass'    => 'CHANGE_ME_SMTP_PASS',   // Dummy SMTP password / app password
    'smtp_timeout' => 15,
    'smtp_debug'   => SMTP::DEBUG_OFF,         // Use SMTP::DEBUG_SERVER temporarily if debugging

    'from_email'   => 'no-reply@evolutics.in', // Sender address shown in From header
    'from_name'    => 'Evolutics Website Enquiries',
    'to_email'     => 'info@evolutics.in',     // Recipient inbox for enquiries
    'to_name'      => 'Evolutics International Pvt. Ltd.',
];

// Allowed return pages (prevents open redirects)
$allowedPages = [
    'index.html',
    'about.html',
    'products.html',
    'industries.html',
    'blog.html',
    'blog-tailored-chemistry.html',
    'blog-carbon-footprint.html',
    'request-quote.html',
    'contact.html',
];

function cleanLine(string $value): string
{
    $value = str_replace(["\r", "\n", "\0"], ' ', $value);
    return trim($value);
}

function cleanBody(string $value): string
{
    $value = str_replace("\0", '', $value);
    return trim($value);
}

function safeReturnPage(array $allowedPages): string
{
    $referer = $_SERVER['HTTP_REFERER'] ?? '';
    if ($referer !== '') {
        $path = parse_url($referer, PHP_URL_PATH);
        if (is_string($path)) {
            $base = basename($path);
            if (in_array($base, $allowedPages, true)) {
                return $base;
            }
        }
    }
    return 'index.html';
}

function renderStatusPage(bool $success, string $title, string $message, string $returnPage): void
{
    $escTitle   = htmlspecialchars($title, ENT_QUOTES, 'UTF-8');
    $escMessage = htmlspecialchars($message, ENT_QUOTES, 'UTF-8');
    $escReturn  = htmlspecialchars($returnPage, ENT_QUOTES, 'UTF-8');
    $accent     = $success ? '#0c3c58' : '#b45309';
    $badgeText  = $success ? 'Enquiry Received' : 'Submission Issue';
    $btnLabel   = ($returnPage === 'index.html') ? 'Back to Home' : 'Return to Previous Page';

    echo '<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>' . $escTitle . ' | Evolutics International Pvt. Ltd.</title>
<link rel="icon" href="images/favicon.png" type="image/png">
<style>
  body {
    margin: 0;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f6f8fb;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
    color: #020e28;
    padding: 24px;
    box-sizing: border-box;
  }
  .card {
    width: 100%;
    max-width: 540px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-top: 4px solid #f4b414;
    border-radius: 8px;
    padding: 40px 36px;
    text-align: center;
    box-shadow: 0 12px 32px rgba(2, 14, 40, 0.08);
  }
  .logo {
    max-height: 44px;
    margin-bottom: 20px;
  }
  .badge {
    display: inline-block;
    padding: 4px 12px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: #ffffff;
    background: ' . $accent . ';
    margin-bottom: 14px;
  }
  h1 {
    margin: 0 0 12px;
    font-size: 24px;
    color: #020e28;
  }
  p {
    margin: 0 0 28px;
    font-size: 15px;
    line-height: 1.6;
    color: #475569;
  }
  .actions {
    display: flex;
    justify-content: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  a.btn {
    display: inline-block;
    padding: 11px 22px;
    border-radius: 4px;
    text-decoration: none;
    font-size: 14px;
    font-weight: 600;
  }
  a.btn-primary {
    background: #0c3c58;
    color: #ffffff;
  }
  a.btn-primary:hover {
    background: #020e28;
  }
  a.btn-secondary {
    background: #f4b414;
    color: #020e28;
  }
</style>
</head>
<body>
  <div class="card">
    <img src="images/logo.png" alt="Evolutics International Pvt. Ltd." class="logo">
    <div><span class="badge">' . $badgeText . '</span></div>
    <h1>' . $escTitle . '</h1>
    <p>' . $escMessage . '</p>
    <div class="actions">
      <a class="btn btn-primary" href="' . $escReturn . '">' . $btnLabel . '</a>
      <a class="btn btn-secondary" href="mailto:info@evolutics.in">Email info@evolutics.in</a>
    </div>
  </div>
</body>
</html>';
}

$returnPage = safeReturnPage($allowedPages);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    http_response_code(405);
    renderStatusPage(
        false,
        'Invalid Request',
        'Please submit your enquiry through one of the forms on our website.',
        $returnPage
    );
    exit;
}

// Collect fields across all Evolutics website forms
$name     = cleanLine((string) ($_POST['username'] ?? ''));
$company  = cleanLine((string) ($_POST['company'] ?? ($_POST['subject'] ?? '')));
$email    = cleanLine((string) ($_POST['email'] ?? ''));
$phone    = cleanLine((string) ($_POST['phone'] ?? ''));
$industry = cleanLine((string) ($_POST['category'] ?? ($_POST['service'] ?? '')));
$product  = cleanLine((string) ($_POST['product'] ?? ''));
$quantity = cleanLine((string) ($_POST['quantity'] ?? ''));
$message  = cleanBody((string) ($_POST['message'] ?? ''));

$hasContent = ($name !== '' || $phone !== '' || $industry !== '' || $product !== '' || $message !== '');

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || !$hasContent) {
    http_response_code(400);
    renderStatusPage(
        false,
        'Please Check Your Details',
        'A valid email address and enquiry details are required before submitting. Please go back and try again.',
        $returnPage
    );
    exit;
}

// Build subject & plain-text body
$subjectParts = ['Website Enquiry'];
if ($product !== '') {
    $subjectParts[] = $product;
} elseif ($industry !== '') {
    $subjectParts[] = $industry;
} elseif ($company !== '') {
    $subjectParts[] = $company;
}
$subject = implode(' - ', $subjectParts);

$lines = [
    'New enquiry submitted via the Evolutics website.',
    'Source Page: ' . $returnPage,
    'Submitted At: ' . date('Y-m-d H:i:s T'),
    str_repeat('-', 50),
];
if ($name !== '')     { $lines[] = 'Name: ' . $name; }
if ($company !== '')  { $lines[] = 'Company: ' . $company; }
$lines[] = 'Email: ' . $email;
if ($phone !== '')    { $lines[] = 'Phone: ' . $phone; }
if ($industry !== '') { $lines[] = 'Industry / Solution: ' . $industry; }
if ($product !== '')  { $lines[] = 'Product: ' . $product; }
if ($quantity !== '') { $lines[] = 'Quantity & Packaging: ' . $quantity; }
if ($message !== '')  {
    $lines[] = '';
    $lines[] = 'Message / Specifications:';
    $lines[] = $message;
}
$body = implode("\n", $lines);

$mail = new PHPMailer(true);

try {
    $mail->CharSet = PHPMailer::CHARSET_UTF8;

    if (!empty($config['smtp_enabled'])) {
        $mail->isSMTP();
        $mail->SMTPDebug  = (int) $config['smtp_debug'];
        $mail->Host       = (string) $config['smtp_host'];
        $mail->Port       = (int) $config['smtp_port'];
        $mail->Timeout    = (int) $config['smtp_timeout'];
        $mail->SMTPAuth   = (bool) $config['smtp_auth'];
        $mail->Username   = (string) $config['smtp_user'];
        $mail->Password   = (string) $config['smtp_pass'];

        $secure = strtolower((string) $config['smtp_secure']);
        if ($secure === 'tls') {
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        } elseif ($secure === 'ssl') {
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
        } else {
            $mail->SMTPSecure = '';
            $mail->SMTPAutoTLS = false;
        }
    } else {
        $mail->isMail();
    }

    $mail->setFrom($config['from_email'], $config['from_name']);
    $mail->addAddress($config['to_email'], $config['to_name']);
    $mail->addReplyTo($email, $name);

    $mail->isHTML(false);
    $mail->Subject = $subject;
    $mail->Body    = $body;

    $mail->send();

    renderStatusPage(
        true,
        'Thank You for Your Enquiry',
        'Your enquiry has been sent successfully to Evolutics International Pvt. Ltd. Our team will get back to you shortly.',
        $returnPage
    );
} catch (Exception $e) {
    error_log('Evolutics PHPMailer error: ' . $mail->ErrorInfo);
    http_response_code(500);
    renderStatusPage(
        false,
        'Unable to Send Enquiry',
        'We could not deliver your enquiry right now. Please try again later or email us directly at info@evolutics.in.',
        $returnPage
    );
}
