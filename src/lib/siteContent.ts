/**
 * Editable page copy for the public site.
 *
 * These defaults are what visitors see until an admin saves a section in
 * Admin > Page Content. Saved sections live in the `site_content` table, one row
 * per section, and are layered over these defaults.
 *
 * The admin editor is generated from the shape of this object, so adding a field
 * here is enough to make it editable. Field names carry meaning to the editor:
 *   icon            -> icon picker
 *   tone            -> tile colour picker
 *   image / logo    -> image upload
 *
 * Text can use live tokens, filled from the database on every render:
 *   {models} {categories} {brands} {dealers} {cities} {cityList}
 * Where a field says so in its default, {name} is the vehicle, brand or category on that page.
 */

export const ICON_NAMES = [
    "truck", "bus", "zap", "wrench", "shield", "calendar", "phone", "headphones", "leaf",
    "map-pin", "award", "factory", "globe", "ambulance", "flame", "heart", "settings", "activity", "users",
] as const;

export const TONES = ["blue", "light", "gold"] as const;

export const DEFAULT_SITE_CONTENT = {
    global: {
        companyBlurb:
            "Al Nasir Motors Pakistan is your trusted partner for commercial mobility, delivering dependable trucks, vans, buses, and special-purpose vehicles for modern business needs.",
        whatsappMessage: "Hello! I'm interested in Al Nasir Motors Pakistan vehicles. Can you help me?",
        businessHours: ["Mon - Fri: 9:00 AM - 6:00 PM", "Sat: 9:00 AM - 2:00 PM"],
        quoteButtonLabel: "Get a quote",
        dealerButtonLabel: "Find a dealer",
    },
    home: {
        heroLineOne: "Drive smart,",
        heroLineTwo: "with Al Nasir Motors",
        heroText:
            "Mini trucks to heavy haulers. Electric to diesel. {models} model series built for Pakistani roads.",
        heroPrimaryLabel: "Explore vehicles",
        heroPrimaryLink: "/products",
        heroSecondaryLabel: "Get a quote",
        heroSecondaryLink: "/get-quote",

        clientsTitle: "Trusted by industry leaders",
        clientsText: "Organizations we work with, together with Al-Bashir Custom Fabrication.",

        rangeTitle: "Explore our vehicles",
        rangeText: "Built for performance. Designed for your business.",
        rangeButtonLabel: "View all products",

        brandsTitle: "CHTC brands in Pakistan",
        brandTiles: [
            { title: "Kama vans and trucks", link: "/brands/kama", image: "/images/Figma-imgs/kama-figma-img.webp", tone: "blue" },
            { title: "CHTC coasters", link: "/products/coaster", image: "/images/Figma-imgs/Chtc-figma-img.webp", tone: "light" },
            { title: "Kinwin buses", link: "/brands/kinwin", image: "/images/Figma-imgs/kinwin-coach.webp", tone: "gold" },
        ],

        whyTitle: "Built for Pakistan",
        whyStatement:
            "Over 50 years of delivering reliable commercial vehicles, engineered for Pakistani roads and businesses.",
        whyStats: [
            {
                value: "{models}",
                label: "Vehicle series",
                text: "From light pickups to heavy-duty trucks, vans, and buses, we have the right vehicle for every business need.",
            },
            {
                value: "100%",
                label: "Genuine parts",
                text: "Nationwide service network with genuine spare parts, scheduled maintenance, and warranty coverage.",
            },
            {
                value: "{cities}",
                label: "Dealer cities",
                text: "Authorized dealers in {cityList}.",
            },
        ],
        whyPoints: [
            { icon: "shield", title: "Reliable performance", text: "Built to deliver, every time." },
            { icon: "wrench", title: "Low maintenance", text: "Designed for cost efficiency." },
            { icon: "leaf", title: "Eco-friendly options", text: "Driving a sustainable future." },
            { icon: "headphones", title: "After-sales support", text: "We're with you all the way." },
        ],

        fabricationTitle: "Specialized vehicles, built in-house",
        fabricationText:
            "Al-Bashir Custom Fabrication creates ambulances, mortuary vehicles, fire and rescue vehicles, mobile health units, and recreational and luxury vehicles. Ranked 3rd in South Asia and 1st in Pakistan with 90% market share nationwide.",
        fabricationImage: "/images/fabrication-hero.webp",
        fabricationButtonLabel: "See what we build",

        testimonialsTitle: "Trusted by businesses across Pakistan",
        testimonialsText:
            "Real stories from fleet operators who rely on our vehicles, parts, and nationwide support.",

        ctaTitle: "Ready to drive your business forward?",
        ctaText:
            "Get in touch with our sales team for personalized vehicle recommendations and competitive pricing.",
        ctaImage: "/images/Figma-imgs/kinwin-bus-left.webp",
    },
    pageHeaders: {
        products: {
            title: "Our products",
            text: "Explore our complete range of commercial vehicles, from nimble mini trucks to heavy-duty dumpers, electric vehicles, and passenger buses.",
        },
        compare: {
            title: "Compare vehicles",
            text: "Compare up to three vehicles side by side before requesting a quote.",
        },
        brands: {
            title: "CHTC brands",
            text: "One commitment across every brand: delivering the right vehicle for every need in Pakistan.",
        },
        findDealer: {
            title: "Find a dealer",
            text: "Locate authorized Al Nasir Motors dealers across Pakistan. Filter by city, province, or service type.",
        },
        news: {
            title: "News and events",
            text: "Latest company news, press releases, product launches, and event coverage.",
        },
        gallery: {
            title: "Gallery",
            text: "Product photos, events, facility images, and customer delivery pictures.",
        },
        testimonials: {
            title: "Testimonials",
            text: "Real feedback from businesses that rely on our commercial vehicles and nationwide support.",
        },
        contact: {
            title: "Contact us",
            text: "Get in touch with our team via form, phone, email, or WhatsApp.",
        },
        quote: {
            title: "Get a quote",
            text: "Fill out the form and our sales team will contact you with a personalized quote.",
        },
        trackInquiry: {
            title: "Track your inquiry",
            text: "Use your reference number to check where your inquiry stands. No login required.",
        },
        team: {
            title: "Leadership and team",
            text: "The people driving Al Nasir Motors Pakistan.",
        },
        clients: {
            title: "Valued clients",
            text: "Trusted organizations and transport programs we serve.",
        },
        certifications: {
            title: "Quality and certifications",
            text: "Compliance and quality certifications for our operations and products.",
        },
    },
    brands: {
        items: [
            {
                slug: "kama",
                name: "Kama",
                logo: "/images/kama-round.webp",
                title: "CHTC Kama",
                intro: "Flagship commercial vehicle lineup for Pakistan, from compact mini trucks to heavy-duty and EV solutions.",
                summary:
                    "Kama is our core in-market brand, with a full local lineup and support. Compare available models and move straight to a quote or your nearest dealer.",
                highlights: [
                    "Mini, light, dumper and EV trucks",
                    "Local after-sales and parts support",
                    "Built for Pakistan operating conditions",
                ],
                officialUrl: "",
            },
            {
                slug: "kinwin",
                name: "Kinwin",
                logo: "/images/kinwin logo.webp",
                title: "CHTC Kinwin",
                intro: "Passenger bus platform focused on comfort, reliability, and long-route efficiency for private and fleet operators.",
                summary:
                    "Kinwin supports transport use cases including labor movement, intercity operations, and institutional fleets with modern bus options.",
                highlights: [
                    "9m and 12.5m bus range",
                    "Fleet-ready passenger configurations",
                    "Quotation and delivery support in Pakistan",
                ],
                officialUrl: "",
            },
            {
                slug: "joylong",
                name: "Joylong",
                logo: "/images/joylong-logo.webp",
                title: "Joylong Pakistan",
                intro: "Passenger-focused vehicles designed for commercial mobility, tourism, and institutional transport.",
                summary:
                    "Joylong runs its own official Pakistan website. Browse the complete lineup, announcements, and latest details there.",
                highlights: [
                    "Passenger comfort-first platform",
                    "Commercial and institutional utility",
                ],
                officialUrl: "https://www.joylongpakistan.com/",
            },
        ],
    },
    about: {
        title: "About Al Nasir Motors",
        text: "Half a century in Pakistan's automotive business, partnered with KAMA Auto, a globally recognized force in commercial vehicles.",
        legacyTitle: "Founding legacy in Pakistan",
        legacyParagraphs: [
            "Al-Bashir Group has been in the automotive business for more than half a century. Our chairman, Mr. Bashir Uddin Malik (Basheeruddin Malik), began his journey in spare parts sales under Al-Nasir Motors, a name known for quality and excellence.",
            "His strong reputation helped build a rapid national footprint in parts sales, and he later became one of the first preferred partners for Toyota and Hino as a pioneer dealer.",
            "With consistent year-on-year growth and strong operational performance, the group developed one of the largest dealership footprints in the Toyota network (Toyota Faisalabad, Sargodha, Lyallpur, and Chenab) and grew into one of the largest dealership groups in the country across passenger and commercial vehicle segments.",
        ],
        leadershipTitle: "Leadership",
        partnerTitle: "A legacy of growth and global confidence",
        partnerParagraphs: [
            "Established in 1993, KAMA Auto quickly emerged as a prominent name in the commercial vehicle sector and was publicly listed on the Shanghai Stock Exchange in 1998. As a core enterprise under SINOMACH, a Fortune Global 500 industrial giant, KAMA combines the stability of large-scale state-backed industry with the agility needed for modern transport markets.",
            "Today, with total assets surpassing RMB 3.2 billion and more than 4,000 employees, KAMA stands among the world's notable commercial vehicle manufacturers, trusted by businesses seeking reliability, efficiency, and long-term value.",
        ],
        highlights: [
            { icon: "globe", title: "Global industrial heritage", text: "KAMA Auto is a core enterprise under SINOMACH, a Fortune Global 500 group directly overseen by the central government of China." },
            { icon: "factory", title: "Strong manufacturing scale", text: "With total assets exceeding RMB 3.2 billion and a workforce of over 4,000 professionals, KAMA has built deep manufacturing strength." },
            { icon: "award", title: "Listed and trusted", text: "Established in 1993 and listed on the Shanghai Stock Exchange in 1998, KAMA has earned long-term trust across international markets." },
            { icon: "leaf", title: "Future-ready mobility", text: "Through continued investment in new energy technologies, KAMA is accelerating the shift toward cleaner and smarter transportation." },
        ],
        timelineTitle: "Partnerships and expansion",
        timeline: [
            { year: "1993", title: "KAMA Auto founded", text: "KAMA Auto was established and began its journey toward becoming a major commercial vehicle manufacturer." },
            { year: "1998", title: "Public listing", text: "KAMA Auto was listed on the Shanghai Stock Exchange, marking an important milestone in corporate growth and governance." },
            { year: "2010", title: "Strategic partnership with Dongfeng", text: "Shandong Dongfeng KAMA Vehicle Co., Ltd. was formed through strategic cooperation, with KAMA Auto holding a controlling 51% share." },
            { year: "2019", title: "Ganzhou branch launched", text: "A major expansion focused on innovation and high technology to accelerate the development of new energy vehicles." },
        ],
        qualityTitle: "Quality you can trust",
        qualityText:
            "As an ISO9001-certified commercial vehicle enterprise, KAMA aligns every stage of development with market needs, engineering discipline, and strict quality standards. The result is dependable performance backed by comprehensive technical service.",
        reasonsTitle: "Why choose KAMA Auto",
        reasons: [
            "Over 30 years of experience in commercial vehicle manufacturing",
            "Backed by one of the world's largest state-owned industrial groups",
            "Continuous progress in electric and green mobility technologies",
            "Reliable products supported by professional technical services",
        ],
        missionTitle: "Our mission in Pakistan",
        missionText:
            "We bring this global legacy to local businesses through reliable products, strong after-sales support, and a long-term commitment to transport excellence: vehicles that move businesses forward with confidence.",
    },
    quality: {
        commitmentTitle: "Commitment to quality",
        commitmentText:
            "At Al Nasir Motors, we adhere to the highest international standards for automotive excellence. Our operations are guided by rigorous quality control protocols to ensure every vehicle delivered meets Pakistan's safety and environmental regulations.",
        // Shown until the first certificate is added in Admin > Media.
        standards: [
            { title: "ISO 9001:2015 (Quality Management)", text: "International standard for quality management systems." },
            { title: "PQR (Pakistan Quality Standards)", text: "Certified compliance with national automotive manufacturing standards." },
            { title: "Euro II / Euro IV Emission Standards", text: "Adherence to environmental protocols for commercial vehicles." },
            { title: "Health & Safety Compliance", text: "Workplace and operational safety certifications." },
        ],
        processTitle: "Our compliance process",
        process: [
            { icon: "settings", title: "Pre-delivery inspection", text: "Every vehicle undergoes a comprehensive 50-point quality check before release." },
            { icon: "activity", title: "Safety testing", text: "Strict adherence to local and international road safety protocols." },
            { icon: "users", title: "After-sales compliance", text: "Ensuring long-term operational compliance and scheduled maintenance." },
        ],
    },
    fabrication: {
        title: "Al-Bashir Custom Fabrication",
        text: "Pakistan's #1 vehicle fabrication facility, turning specialized vehicle visions into reality since 1987. A Lahore Central Motors venture.",
        logo: "/images/al-bcf-logo.webp",
        slides: [
            { image: "/images/al-bcf/hero/image-1.webp", title: "Security vehicles" },
            { image: "/images/al-bcf/hero/image-2.webp", title: "Ambulance" },
            { image: "/images/al-bcf/hero/image-3.webp", title: "Quick response vehicle" },
        ],
        stats: [
            { value: "1987", label: "Year founded" },
            { value: "#1", label: "Fabricator in Pakistan" },
            { value: "#3", label: "Ranked in South Asia" },
            { value: "90%", label: "National market share" },
        ],
        servicesTitle: "What we build",
        servicesText: "14+ specialized vehicle types, all purpose-built.",
        services: [
            { title: "Ambulances", text: "Advanced life-support systems and medical-grade interiors.", image: "/images/al-bcf/services/ambulance-service.webp" },
            { title: "Fire and rescue", text: "Integrated water tanks, pump systems and emergency gear.", image: "/images/al-bcf/services/fire-and-rescue-vehicles.webp" },
            { title: "Mortuary vehicles", text: "Refrigerated compartments and dignified interiors.", image: "/images/al-bcf/services/mortuary-vehicles.webp" },
            { title: "Mobile health units", text: "Fully functional mobile clinics for remote communities.", image: "/images/al-bcf/services/ambulance-service.webp" },
        ],
        alsoBuilt: ["Luxury coaches", "Mobile workshops", "Armoured vehicles", "Recreational vans", "Command centers"],
        clientsTitle: "Trusted by industry leaders",
        teamTitle: "The people behind AL-BCF",
        ctaTitle: "Want to commission a vehicle?",
        ctaText:
            "Visit AL-BCF's dedicated portal for full product catalogs, custom orders, specifications, and direct quotation requests.",
        websiteUrl: "https://www.al-bcf.com",
        phone: "+92-310-7777655",
        email: "info@al-bcf.com",
        address: "19 KM Multan Road, Lahore",
    },
    afterSales: {
        title: "After sales",
        text: "Spare parts, scheduled maintenance, warranty information, and service appointments.",
        services: [
            { icon: "wrench", title: "Spare parts", text: "Genuine spare parts available at all authorized Al Nasir Motors service centers nationwide." },
            { icon: "calendar", title: "Scheduled maintenance", text: "Regular maintenance schedules to keep your vehicle running at peak performance." },
            { icon: "shield", title: "Warranty", text: "Comprehensive warranty coverage on all new Al Nasir Motors vehicles." },
            { icon: "phone", title: "Service appointment", text: "Book a service appointment online or call our helpline." },
        ],
        formTitle: "Service and parts request",
        formText: "Every after-sales request gets a public reference, so you can check progress without calling first.",
    },
    careers: {
        title: "Careers",
        text: "Build your future with Al Nasir Motors Pakistan. We are always looking for passionate professionals in sales, after-sales, technical operations, and customer support.",
        emptyTitle: "No current openings",
        emptyText: "We do not have active vacancies right now. New opportunities will be listed here once posted by HR.",
        whyTitle: "Why join us",
        whyText:
            "Our teams work on commercial transport solutions across Pakistan, with a strong focus on quality, ownership, and customer impact.",
    },
    messages: {
        quote: {
            formTitle: "Tell us what you need",
            formText: "Fill in the request below and we will send pricing and availability to your email and phone.",
            trackTitle: "Request a quote and track it later with one reference",
            trackText:
                "Every submitted quote gets a public reference. You will see it right away, receive it by email, and can check the status anytime without logging in.",
            steps: [
                { title: "Received", text: "Your request was submitted successfully." },
                { title: "In review", text: "Our sales team is checking the details." },
                { title: "Responded", text: "The quote is sent back to you." },
            ],
        },
        product: {
            panelTitle: "Interested in this vehicle?",
            panelText: "Get a quote for pricing and delivery. Ask a question for technical details and guidance.",
            galleryTitle: "Interior, driving and exterior gallery",
            galleryText: "Explore detailed views of the {name}.",
            seatLayoutText: "A top-view layout showing cabin flow, seating distribution and entry zones.",
            inquiryTitle: "Send a product inquiry",
            inquiryText:
                "Use this form for technical questions, product compatibility, documentation and guidance. For pricing and delivery, request a quote instead.",
        },
        emptyCategory: {
            title: "Products coming soon",
            text: "We are preparing our {name} catalog. Check back soon or contact us for immediate inquiries.",
        },
        emptyBrand: {
            title: "Products coming soon",
            text: "We are adding the {name} range for Pakistan. Share your requirement and our team will suggest current options.",
        },
        emptyGallery: {
            title: "No photos yet",
            text: "New photos will appear here as soon as they are added. In the meantime, browse our vehicles or read the latest news.",
        },
        contact: { formTitle: "Send us a message" },
        newsInquiry: {
            title: "Need more information?",
            text: "This post is related to a launch or promotion. Submit an inquiry and our team will share complete details, availability, and pricing guidance.",
        },
        review: {
            title: "Share your experience",
            text: "Tell us about your fleet, service, or purchase experience with Al Nasir Motors.",
            thanksTitle: "Thank you for your feedback",
            thanksText: "Your review has been submitted. Our team will check it shortly, and approved reviews appear on the website.",
        },
        tracking: {
            receivedText: "Your inquiry is logged and waiting for a team review.",
            inReviewText: "Our team is checking the details and preparing a response.",
            respondedText: "A reply has been sent and your inquiry is now closed out.",
        },
    },
    privacy: {
        title: "Privacy policy",
        text: "Learn how Al Nasir Motors Pakistan handles your information when you use our website.",
        updated: "Established March 15, 2026. Last updated March 15, 2026.",
        sections: [
            {
                title: "Scope and Commitment",
                paragraphs: [
                    "This Privacy Policy explains how Al Nasir Motors Pakistan (we, us, or our) collects, uses, stores, and protects personal information when you use this website (the Site).",
                    "This policy should be read together with our Terms of Service available on this Site.",
                    "We are committed to handling your personal information in accordance with applicable laws of Pakistan.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Information We Collect",
                paragraphs: [
                    "We may collect information that you provide directly through forms, inquiries, emails, dealership requests, quotation requests, job applications, newsletter subscriptions, or other interactions with us.",
                    "We may also receive relevant information from our affiliates, authorized dealers, business partners, social media channels, and service providers where permitted by law.",
                ],
                bullets: [
                    "Identity details: name, age, date of birth, gender, and profile image (where applicable).",
                    "Contact details: phone number, email address, residential or mailing address, and city.",
                    "Product and service details: vehicle model of interest, quotation details, service/dealer preferences, and related communications.",
                    "Technical and usage details: IP address, browser type, device information, visited pages, and interaction data collected through cookies or analytics tools.",
                ],
            },
            {
                title: "How We Use Your Information",
                paragraphs: [
                    "We process personal information lawfully and fairly for legitimate business and customer support purposes.",
                ],
                bullets: [
                    "To respond to your inquiries, provide quotes, and arrange dealership or after-sales follow-up.",
                    "To improve our products, services, website content, and customer experience.",
                    "To send administrative updates, service messages, and promotional communications (where you have consented or where otherwise legally permitted).",
                    "To conduct analytics, internal reporting, record updates, and market research.",
                    "To comply with legal obligations, enforce policies, and protect our rights.",
                ],
            },
            {
                title: "Promotional Communications and Your Choices",
                paragraphs: [
                    "Where required, we will request your consent before sending promotional emails, SMS, or similar communications.",
                    "You may opt out at any time by using the unsubscribe option in a message or by contacting us through the Contact page.",
                    "Operational and service-related notices may still be sent where necessary for account, inquiry, order, or service management.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Disclosure of Personal Information",
                paragraphs: [
                    "We do not sell your personal information. We may share personal information only when necessary and legally permitted.",
                ],
                bullets: [
                    "Within Al Nasir Motors Pakistan and affiliated entities for customer support and operational purposes.",
                    "With authorized dealers, distributors, and service partners to fulfill your requests.",
                    "With technology, hosting, analytics, and communication service providers acting on our instructions.",
                    "With legal, tax, audit, and professional advisors where required.",
                    "With regulators, courts, or authorities when required by law or to protect legal rights.",
                ],
            },
            {
                title: "Data Security",
                paragraphs: [
                    "We implement reasonable technical and organizational safeguards to protect personal information against unauthorized access, alteration, disclosure, misuse, or loss.",
                    "No transmission over the internet and no storage system can be guaranteed as 100% secure. While we take appropriate precautions, absolute security cannot be guaranteed.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Cookies and Tracking",
                paragraphs: [
                    "This Site uses cookies and similar technologies to improve functionality, understand user behavior, and enhance browsing experience.",
                    "Cookies help us understand which pages are useful, measure traffic, and optimize website performance.",
                    "You can manage or disable cookies from your browser settings. Some parts of the Site may not function properly if cookies are disabled.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Third-Party Links",
                paragraphs: [
                    "This Site may contain links to external websites that are not operated by us. We are not responsible for the content, security, or privacy practices of third-party sites.",
                    "We encourage you to review the privacy policies of any third-party websites you visit.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Data Retention",
                paragraphs: [
                    "We retain personal information only for as long as necessary to fulfill the purposes described in this policy, unless a longer retention period is required by law.",
                    "When data is no longer required, we take reasonable steps to securely delete or anonymize it.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Policy Updates",
                paragraphs: [
                    "We may revise this Privacy Policy from time to time. Any changes become effective when the updated version is posted on this page.",
                    "We recommend reviewing this page periodically to stay informed about how we protect your information.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Contact Us",
                paragraphs: [
                    "If you have questions, concerns, or requests related to this Privacy Policy or your personal information, please contact us through the details provided on our Contact page.",
                ],
                bullets: [] as string[],
            },
        ],
    },
    terms: {
        title: "Terms of service",
        text: "Please review these terms carefully before using the Al Nasir Motors Pakistan website.",
        updated: "Effective date: March 15, 2026.",
        sections: [
            {
                title: "Acceptance of Terms",
                paragraphs: [
                    "By accessing or using this website (the Site), you agree to be bound by these Terms of Service and our Privacy Policy. If you do not agree, please do not use this Site.",
                    "These terms govern your relationship with Al Nasir Motors Pakistan (the Company, we, us, or our) in connection with your use of this Site.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Site Operator",
                paragraphs: [
                    "This Site is operated by Al Nasir Motors Pakistan for users in Pakistan. Product specifications, pricing, and availability may vary and may be updated without prior notice.",
                    "For official correspondence regarding these terms, please use the contact channels listed on our Contact page.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Intellectual Property",
                paragraphs: [
                    "All materials on this Site, including text, graphics, images, logos, videos, layout, and software, are protected by copyright, trademark, and other intellectual property laws.",
                    "You may not copy, reproduce, modify, republish, distribute, transmit, display, sell, or exploit any content from this Site for commercial use without prior written consent from the Company.",
                    "Limited personal, non-commercial use is permitted only if all ownership notices remain intact and the source is acknowledged.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Disclaimer and Limitation of Liability",
                paragraphs: [
                    "The content on this Site is provided for general information purposes only. While we aim to keep information accurate and current, we make no express or implied warranties regarding completeness, accuracy, reliability, merchantability, fitness for a particular purpose, or non-infringement.",
                    "To the maximum extent permitted by applicable law, the Company is not liable for any direct, indirect, incidental, special, or consequential loss or damage arising from your use of, or inability to use, this Site.",
                    "We are not responsible for loss caused by malware, viruses, distributed denial-of-service attacks, or other technically harmful material that may affect your devices, software, data, or systems.",
                    "Any third-party links are provided for convenience only. We do not control and are not responsible for the content, policies, or practices of third-party websites.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Business and Consumer Use",
                paragraphs: [
                    "If you use this Site for business purposes, you acknowledge that we are not liable for loss of profit, revenue, contracts, anticipated savings, goodwill, or business opportunity.",
                    "If you are a consumer, you agree to use this Site for lawful and personal purposes only and not for unauthorized commercial activity.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Changes to Terms and Site Operations",
                paragraphs: [
                    "We may revise these Terms of Service, the Privacy Policy, and other Site policies at any time. Updated versions become effective when posted on this page.",
                    "We may modify, suspend, or discontinue any part of this Site at any time, including for maintenance, technical updates, security reasons, or operational requirements.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Governing Law and Jurisdiction",
                paragraphs: [
                    "These Terms of Service are governed by the laws of Pakistan. Any dispute or claim arising out of or in connection with this Site will be subject to the exclusive jurisdiction of the courts of Pakistan.",
                    "This Site is intended for users in Pakistan. We make no representation that the content is appropriate or available in other jurisdictions.",
                ],
                bullets: [] as string[],
            },
            {
                title: "Questions About These Terms",
                paragraphs: [
                    "If you need clarification regarding these terms, please contact us through the details provided on the Contact page.",
                ],
                bullets: [] as string[],
            },
        ],
    },
};

export type SiteContent = typeof DEFAULT_SITE_CONTENT;
export type SiteContentKey = keyof SiteContent;

export const SITE_CONTENT_LABELS: Record<SiteContentKey, { label: string; path: string }> = {
    home: { label: "Home page", path: "/" },
    global: { label: "Shared text", path: "/contact" },
    pageHeaders: { label: "Page headings", path: "/products" },
    brands: { label: "Brands", path: "/brands" },
    about: { label: "About", path: "/about" },
    quality: { label: "Quality", path: "/about/certifications" },
    fabrication: { label: "Fabrication", path: "/fabrication" },
    afterSales: { label: "After sales", path: "/after-sales" },
    careers: { label: "Careers", path: "/careers" },
    messages: { label: "Forms and messages", path: "/get-quote" },
    privacy: { label: "Privacy policy", path: "/privacy" },
    terms: { label: "Terms of service", path: "/terms" },
};

export const isSiteContentKey = (value: unknown): value is SiteContentKey =>
    typeof value === "string" && Object.prototype.hasOwnProperty.call(DEFAULT_SITE_CONTENT, value);

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Layer saved content over the defaults, keeping only values whose shape matches.
 * A malformed or outdated row can therefore never crash a public page.
 */
export function mergeContent<T>(fallback: T, saved: unknown): T {
    if (Array.isArray(fallback)) {
        if (!Array.isArray(saved)) return fallback;
        const template: unknown = fallback[0];
        if (isRecord(template)) {
            // New list items only inherit the shape, never the first default's text.
            const blank = emptyLike(template);
            return saved.filter(isRecord).map((item) => {
                const merged: Record<string, unknown> = mergeContent(blank, item);
                for (const key of Object.keys(merged)) {
                    if (!(key in item) && Array.isArray(merged[key])) merged[key] = [];
                }
                return merged;
            }) as T;
        }
        // Every other list in the model is a list of strings, including ones that default to empty.
        return saved.filter((item) => typeof item === "string" && item.trim() !== "") as T;
    }
    if (isRecord(fallback)) {
        if (!isRecord(saved)) return fallback;
        return Object.fromEntries(
            Object.entries(fallback).map(([key, value]) => [key, key in saved ? mergeContent(value, saved[key]) : value])
        ) as T;
    }
    return typeof saved === typeof fallback ? (saved as T) : fallback;
}

/** Same shape with blank text. Lists keep one blank entry so their own shape survives. */
export function emptyLike<T>(value: T): T {
    if (Array.isArray(value)) return (value.length > 0 ? [emptyLike(value[0])] : []) as T;
    if (isRecord(value)) {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, emptyLike(item)])) as T;
    }
    return "" as T;
}

export type ContentTokens = Record<"models" | "categories" | "brands" | "dealers" | "cities" | "cityList", string>;

/** Replace {models}, {cities} and friends everywhere inside a content value. */
export function fillTokens<T>(value: T, tokens: ContentTokens): T {
    if (typeof value === "string") {
        return value.replace(/\{(\w+)\}/g, (match, name: string) => tokens[name as keyof ContentTokens] ?? match) as T;
    }
    if (Array.isArray(value)) return value.map((item) => fillTokens(item, tokens)) as T;
    if (isRecord(value)) {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fillTokens(item, tokens)])) as T;
    }
    return value;
}

export function formatList(items: string[]): string {
    if (items.length < 2) return items[0] ?? "";
    return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
