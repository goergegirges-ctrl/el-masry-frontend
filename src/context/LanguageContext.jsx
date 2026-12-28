import React, { useState, useEffect } from 'react';
import { translations } from '../translations/index.js';

import { LanguageContext } from './languageState'

export const LanguageProvider = ({ children }) => {
    const [language, setLanguageState] = useState(() => {
        return localStorage.getItem('elmasry-lang') || 'ar';
    });

    const setLanguage = (lang) => {
        setLanguageState(lang);
        localStorage.setItem('elmasry-lang', lang);
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    };

    useEffect(() => {
        document.documentElement.lang = language;
        document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    }, [language]);

    const t = React.useCallback((key) =>
        translations[language]?.[key] ?? translations.en[key] ?? key,[language]);

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
};\n