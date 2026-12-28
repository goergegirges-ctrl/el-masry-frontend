import { useEffect, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { exchangeCallback } from '../../utils/supabaseClient';
import { StoreContext } from '../../context/storeState';
import { toast } from 'react-toastify';
import { useLanguage } from '../../context/languageState';
import SEO from '../../components/SEO/SEO';

const AuthCallback = () => {
    const navigate = useNavigate();
    const { setToken, setUserData, syncUserWishlist } = useContext(StoreContext);
    const { t } = useLanguage();

    const exchange = useRef(null);
    const handled = useRef(false);

    useEffect(() => {
        let active = true;
        // React can replay effects while the single-use code is in flight.
        exchange.current ??= exchangeCallback();
        const finish = async () => {
            const login = await exchange.current.catch(() => null);
            if (!active || handled.current) return;
            handled.current = true;
            try {
                if (!login) throw new Error('Sign-in failed');
                const { token, user } = login;
                sessionStorage.setItem('user', JSON.stringify(user));
                sessionStorage.setItem('token', token);
                setToken(token);
                setUserData(user);
                await syncUserWishlist(token, user);
                toast.success(t('auth_welcomeToast'));
                navigate('/', { replace: true });
            } catch {
                toast.error(t('auth_oauthError'));
                navigate('/login', { replace: true });
            }
        };

        finish();
        return () => { active = false; };
    }, [navigate, setToken, setUserData, syncUserWishlist, t]);

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '60vh',
            gap: '16px',
            color: 'var(--ink-500)',
            fontFamily: 'var(--font-en)',
        }}>
            <SEO
                noindex
                title="جاري تسجيل الدخول | المصري إلكترونيكس"
                description="جاري إتمام تسجيل الدخول في المصري إلكترونيكس."
            />
            <div style={{
                width: 40,
                height: 40,
                border: '3px solid var(--line-200)',
                borderTopColor: 'var(--cyan-400)',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
            }} />
            <p style={{ margin: 0, fontSize: 14 }}>{t('auth_oauthProcessing')}</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
};

export default AuthCallback;
