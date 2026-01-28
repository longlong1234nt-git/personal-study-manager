const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { Op } = require('sequelize');
const { sendEmail } = require('../utils/email');

const APP_ORIGIN = process.env.APP_ORIGIN || 'http://localhost:5173';
const RESET_TOKEN_TTL_MIN = Number(process.env.RESET_TOKEN_TTL_MIN || '15');
const isDev = (process.env.NODE_ENV !== 'production');

// ===== Helpers =====
function sha256Hex(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}
const maskEmail = (e = '') => {
  if (!e.includes('@')) return e;
  const [u, d] = e.split('@');
  return (u.length <= 2 ? u[0] : `${u[0]}***${u[u.length - 1]}`) + '@' + d;
};
const log = (...args) => { if (isDev) console.log('[AUTH]', ...args); };
const warn = (...args) => { console.warn('[AUTH][WARN]', ...args); };
const err = (...args) => { console.error('[AUTH][ERROR]', ...args); };

/* ===================== 1) Register ===================== */
exports.register = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;
    log('register attempt:', { email: maskEmail(email), role });

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      log('register duplicate email:', maskEmail(email));
      return res.status(422).json({ message: 'Email đã được sử dụng.' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await User.create({
      username,
      email,
      password_hash: hashedPassword,
      role: role || 'student'
    });

    log('register success:', { user_id: newUser.user_id, email: maskEmail(email), role: newUser.role });
    res.status(201).json({ message: 'User created successfully', userId: newUser.user_id });
  } catch (error) {
    err('register error:', error.message);
    res.status(500).json({ error: error.message });
  }
};

/* ===================== 2) Login ===================== */
exports.login = async (req, res) => {
  try {
    if (!process.env.JWT_SECRET) {
      warn('JWT_SECRET is missing. Set it in .env');
    }
    const { email, password } = req.body;
    log('login attempt:', { email: maskEmail(email) });

    const user = await User.findOne({ where: { email } });
    if (!user) {
      log('login failed: user not found:', maskEmail(email));
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isEqual = await bcrypt.compare(password, user.password_hash);
    if (!isEqual) {
      log('login failed: wrong password:', maskEmail(email));
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.user_id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    log('login success:', { user_id: user.user_id, role: user.role });
    res.status(200).json({ token });
  } catch (error) {
    err('login error:', error.message);
    res.status(500).json({ error: error.message });
  }
};

/* ===================== 3) Forgot password ===================== */
// POST /api/auth/forgot-password
// body: { identifier } // email hoặc username
exports.forgotPassword = async (req, res) => {
  try {
    const { identifier } = req.body || {};
    log('forgotPassword attempt:', { identifier });

    if (!identifier) return res.status(400).json({ message: 'identifier is required' });

    const user = await User.findOne({
      where: {
        [Op.or]: [
          { email: identifier },
          { username: identifier }
        ]
      }
    });

    if (!user) {
      log('forgotPassword: user not found (masked response returned).');
      // Trả về 200 để tránh lộ thông tin
      return res.json({ message: 'Nếu tài khoản tồn tại, email đặt lại đã được gửi.' });
    }

    // Sinh token & lưu hash + expires
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = sha256Hex(resetToken);
    const resetExpires = new Date(Date.now() + RESET_TOKEN_TTL_MIN * 60 * 1000);

    await user.update(
      { password_reset_token: hashedToken, password_reset_expires: resetExpires },
      { fields: ['password_reset_token', 'password_reset_expires'] }
    );
    await user.reload({ attributes: ['email', 'password_reset_token', 'password_reset_expires'] });

    if (isDev) {
      console.log('[DEV] resetUrl =', `${APP_ORIGIN}/reset-password/${resetToken}`);
      console.log('[DEV] token (plain) =', resetToken);
      console.log('[DEV] tokenHash =', hashedToken);
      console.log('[DEV][forgot] saved token len =', user.password_reset_token?.length);
      console.log('[DEV][forgot] saved token     =', user.password_reset_token);
      console.log('[DEV][forgot] expires at      =', user.password_reset_expires?.toISOString?.());
    }

    // Gửi email (không chặn flow nếu lỗi)
    try {
      await sendEmail({
        to: user.email,
        subject: 'Đặt lại mật khẩu - Study Manager',
        html: `
          <div style="font-family:system-ui, -apple-system, Segoe UI, Roboto, sans-serif">
            <h2>Đặt lại mật khẩu</h2>
            <p>Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản học tập.</p>
            <p>Liên kết có hiệu lực trong <b>${RESET_TOKEN_TTL_MIN} phút</b>:</p>
            <p>
              <a href="${APP_ORIGIN}/reset-password/${resetToken}" style="display:inline-block;padding:10px 16px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px">
                Đặt lại mật khẩu
              </a>
            </p>
            <p>Nếu không phải bạn yêu cầu, hãy bỏ qua email này.</p>
          </div>
        `
      });
      log('forgotPassword: email dispatched (or mocked).');
    } catch (e) {
      err('forgotPassword email send failed:', e?.providerBody || e.message);
      // vẫn trả 200 để UX tốt
    }

    return res.json({ message: 'Nếu tài khoản tồn tại, email đặt lại đã được gửi.' });
  } catch (error) {
    err('forgotPassword error:', error.message);
    res.status(500).json({ message: 'Failed to process forgot-password', detail: error.message });
  }
};

/* ===================== 4) Reset password ===================== */
// POST /api/auth/reset-password/:token
// body: { password }
exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body || {};

    log('resetPassword attempt');

    if (!token || !password) {
      log('resetPassword: missing token or password');
      return res.status(400).json({ message: 'token và password là bắt buộc' });
    }
    if (password.length < 8) {
      log('resetPassword: password too short');
      return res.status(400).json({ message: 'Mật khẩu tối thiểu 8 ký tự.' });
    }

    const hashedToken = sha256Hex(token);
    const now = new Date();

    if (isDev) {
      console.log('[DEV][reset] token (plain)   =', token);
      console.log('[DEV][reset] token (sha256)  =', hashedToken);
      console.log('[DEV][reset] now (ISO)       =', now.toISOString());
    }

    // B1: Kiểm tra token có tồn tại (hash || plain), CHƯA xét hạn
    const candidate = await User.findOne({
      where: {
        [Op.or]: [
          { password_reset_token: hashedToken },
          { password_reset_token: token }
        ]
      },
      attributes: ['user_id', 'email', 'password_reset_expires', 'password_reset_token']
    });

    if (!candidate) {
      if (isDev) console.log('[DEV][reset] result: INVALID token (không tìm thấy user).');
      return res.status(400).json({ message: 'Token không hợp lệ. Hãy yêu cầu lại liên kết.' });
    }

    // B2: Kiểm tra hết hạn
    const exp = candidate.password_reset_expires;
    if (!exp || exp <= now) {
      if (isDev) {
        console.log('[DEV][reset] result: EXPIRED. expires at =',
          exp?.toISOString?.());
      }
      return res.status(400).json({ message: 'Token đã hết hạn. Hãy yêu cầu lại liên kết.' });
    }

    // B3: Hợp lệ + còn hạn → cập nhật mật khẩu & xoá token
    const newHash = await bcrypt.hash(password, 12);
    await candidate.update({
      password_hash: newHash,
      password_reset_token: null,
      password_reset_expires: null
    });

    if (isDev) console.log('[DEV][reset] result: SUCCESS. user_id =', candidate.user_id);
    return res.json({ message: 'Mật khẩu đã được cập nhật thành công.' });
  } catch (error) {
    err('resetPassword error:', error.message);
    return res.status(500).json({ message: 'Failed to reset password', detail: error.message });
  }
};

/* ===== (Tuỳ chọn) Handler nhận token trong body (route phụ) ===== */
// POST /api/auth/reset-password (body: { token, password })
exports.resetPasswordBody = async (req, res, next) => {
  try {
    const t = (req.body?.token || '').trim();
    if (!t) {
      log('resetPasswordBody: missing token in body');
      return res.status(400).json({ message: 'token is required' });
    }
    req.params.token = t;
    return exports.resetPassword(req, res, next);
  } catch (e) {
    err('resetPasswordBody error:', e.message);
    return res.status(500).json({ message: 'Failed to reset password', detail: e.message });
  }
};
