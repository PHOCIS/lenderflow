import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ExternalLink } from 'lucide-react';

export default function Footer() {
    const platformLinks = [
        { label: 'Benefits', href: 'https://phocistech.com/benefits', external: true },
        { label: 'Video Tutorials', href: 'https://phocistech.com/tutorials', external: true },
        { label: 'Contact Jack', href: 'mailto:jack@phocistech.com', external: true },
        { label: 'Podcast', href: 'https://phocistech.com/podcast', external: true }
    ];

    const companyLinks = [
        { label: 'Lender Qualification', href: 'https://phocistech.com/qualification', external: true },
        { label: 'About', href: 'https://phocistech.com/about-us', external: true },
        { label: 'Leadership', href: 'https://phocistech.com/leadership', external: true },
        { label: 'Community & Partnerships', href: 'https://phocistech.com/community', external: true },
        { label: 'Compliance', href: 'https://phocistech.com/compliance', external: true },
        { label: 'Media', href: 'https://phocistech.com/media', external: true },
        { label: 'Privacy Policy', href: 'https://phocistech.com/privacy', external: true },
        { label: 'Terms of Service', href: 'https://phocistech.com/terms', external: true },
        { label: 'SMS Policy', href: 'https://phocistech.com/sms-policy', external: true }
    ];

    const connectLinks = [
        { label: 'LinkedIn (Company)', href: 'https://linkedin.com/company/phocistech', external: true },
        { label: 'LinkedIn (CEO)', href: 'https://linkedin.com/in/jack-phocis', external: true },
        { label: 'YouTube', href: 'https://youtube.com/@phocistech', external: true },
        { label: 'Facebook', href: 'https://facebook.com/phocistech', external: true },
        { label: 'Patreon', href: 'https://patreon.com/phocistech', external: true },
        { label: 'Meme Coin', href: 'https://phocistech.com/meme', external: true }
    ];

    const LinkComponent = ({ link }) => {
        if (link.external) {
            return (
                <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm hover:underline transition-colors"
                    style={{ color: '#9AA5A0' }}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#AAF767'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#9AA5A0'}
                >
                    {link.label}
                    <ExternalLink className="w-3 h-3" />
                </a>
            );
        }
        return (
            <Link
                to={createPageUrl(link.page)}
                className="text-sm hover:underline transition-colors"
                style={{ color: '#9AA5A0' }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#AAF767'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#9AA5A0'}
            >
                {link.label}
            </Link>
        );
    };

    return (
        <footer className="border-t mt-auto" style={{ backgroundColor: '#0C120B', borderColor: '#31C16B20' }}>
            <div className="max-w-7xl mx-auto px-6 py-12">
                {/* Main Footer Content */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
                    {/* Brand Block */}
                    <div className="lg:col-span-1">
                        <h3 className="font-bold mb-3" style={{ color: '#AAF767' }}>PHOCIS Tech©</h3>
                        <p className="text-xs leading-relaxed mb-4" style={{ color: '#9AA5A0' }}>
                            PHOCIS Tech© is NOT a bank, we are a fintech escrow alternative. 
                            The Digital Clearing Platform for Direct & Private Lenders. Revolutionizing 
                            post-close capital with institutional-grade security and zero operational disruption.
                        </p>
                        <div className="space-y-2 text-xs">
                            <p style={{ color: '#9AA5A0' }}>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>Contact Jack:</span>
                                {' '}
                                <a 
                                    href="mailto:jack@phocistech.com"
                                    className="hover:underline"
                                    style={{ color: '#9AA5A0' }}
                                    onMouseEnter={(e) => e.currentTarget.style.color = '#AAF767'}
                                    onMouseLeave={(e) => e.currentTarget.style.color = '#9AA5A0'}
                                >
                                    jack@phocistech.com
                                </a>
                            </p>
                            <p style={{ color: '#9AA5A0' }}>
                                <span className="font-semibold" style={{ color: '#AAF767' }}>Call or Text:</span>
                                {' '}
                                <a 
                                    href="tel:8776796879"
                                    className="hover:underline"
                                    style={{ color: '#9AA5A0' }}
                                    onMouseEnter={(e) => e.currentTarget.style.color = '#AAF767'}
                                    onMouseLeave={(e) => e.currentTarget.style.color = '#9AA5A0'}
                                >
                                    877.679.6879
                                </a>
                            </p>
                        </div>
                    </div>

                    {/* Platform Column */}
                    <div>
                        <h4 className="font-semibold mb-3" style={{ color: '#AAF767' }}>Platform</h4>
                        <ul className="space-y-2">
                            {platformLinks.map((link, idx) => (
                                <li key={idx}>
                                    <LinkComponent link={link} />
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Company Column */}
                    <div>
                        <h4 className="font-semibold mb-3" style={{ color: '#AAF767' }}>Company</h4>
                        <ul className="space-y-2">
                            {companyLinks.map((link, idx) => (
                                <li key={idx}>
                                    <LinkComponent link={link} />
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Connect Column */}
                    <div>
                        <h4 className="font-semibold mb-3" style={{ color: '#AAF767' }}>Connect</h4>
                        <ul className="space-y-2">
                            {connectLinks.map((link, idx) => (
                                <li key={idx}>
                                    <LinkComponent link={link} />
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* Legal Disclosure Block */}
                <div className="pt-8 border-t" style={{ borderColor: '#31C16B20' }}>
                    <div className="space-y-3 mb-6">
                        <p className="text-xs leading-relaxed" style={{ color: '#6B7370' }}>
                            <span className="font-semibold">Legal & Platform Structure Disclosure:</span> PhocisTech Inc. 
                            is the owner and operator of the proprietary PHOCIS Digital Clearing Platform. All technology, 
                            AI agents, automation systems, and digital infrastructure used to facilitate lender services are 
                            proprietary and operated by PhocisTech Inc.
                        </p>
                        <p className="text-xs leading-relaxed" style={{ color: '#6B7370' }}>
                            Banking and financial services are provided through partnerships with Priority LLC, Evolve Bank N.A., 
                            and Wells Fargo Business Banking Member N.A., all federally insured and FDIC-insured financial institutions. 
                            PhocisTech Inc. does not hold customer funds directly. All funds are held by partner banking institutions 
                            under FDIC passthrough insurance coverage, subject to applicable limits.
                        </p>
                        <p className="text-xs leading-relaxed" style={{ color: '#6B7370' }}>
                            Performance metrics presented are illustrative and based on historical platform data. Actual results may 
                            vary based on individual lender circumstances, market conditions, and operational factors. PhocisTech Inc. 
                            is not engaged in providing financial advice, tax guidance, or legal counsel. Lenders should consult their 
                            own professional advisors regarding their specific situations.
                        </p>
                    </div>

                    {/* Copyright */}
                    <div className="pt-4 border-t text-center" style={{ borderColor: '#31C16B20' }}>
                        <p className="text-xs" style={{ color: '#6B7370' }}>
                            © 2025 PHOCIS Tech©. All rights reserved. | Built for Direct & Private Lenders
                        </p>
                    </div>
                </div>
            </div>
        </footer>
    );
}