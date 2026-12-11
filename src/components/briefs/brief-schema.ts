import type { BriefType } from "@/types"

export interface BriefFieldDef {
  key: string
  label: string
  type: "text" | "email" | "url" | "date" | "textarea" | "select" | "checkbox-group" | "logo-examples"
  required?: boolean
  placeholder?: string
  options?: string[]
  colSpan?: 1 | 2
}

export interface LogoExampleGroup {
  key: string
  label: string
  items: { id: string; src: string; legacyVal: string }[]
}

export const LOGO_EXAMPLE_GROUPS: LogoExampleGroup[] = [
  {
    key: "professional",
    label: "Professional",
    items: ["c1.jpg", "c2.jpg", "c3.jpg", "c4.jpg", "c5.jpg", "c6.jpg"].map((f) => ({
      id: f,
      src: `/images/briefs/logo-examples/${f}`,
      legacyVal: `assets/forms/images/images/${f}`,
    })),
  },
  {
    key: "text_only",
    label: "Text Only",
    items: ["t1.png", "t2.png", "t3.jpg", "t4.jpg", "t5.jpg", "t6.jpg"].map((f) => ({
      id: f,
      src: `/images/briefs/logo-examples/${f}`,
      legacyVal: `assets/forms/images/images/${f}`,
    })),
  },
  {
    key: "seals",
    label: "Seals",
    items: ["h1.jpg", "h2.jpg", "h3.jpg", "h4.png", "h5.jpg", "h6.png"].map((f) => ({
      id: f,
      src: `/images/briefs/logo-examples/${f}`,
      legacyVal: `assets/forms/images/images/${f}`,
    })),
  },
  {
    key: "old_world",
    label: "Old World",
    items: ["o1.jpg", "o2.jpg", "o3.png", "o4.jpg", "o5.jpg", "o6.jpg"].map((f) => ({
      id: f,
      src: `/images/briefs/logo-examples/${f}`,
      legacyVal: `assets/forms/images/images/${f}`,
    })),
  },
  {
    key: "whimsical",
    label: "Whimsical",
    items: ["w1.png", "w2.png", "w3.jpg", "w4.png", "w5.jpg", "w6.jpg", "w7.jpg", "w8.jpg"].map((f) => ({
      id: f,
      src: `/images/briefs/logo-examples/${f}`,
      legacyVal: `assets/forms/images/images/${f}`,
    })),
  },
]

export interface BriefSectionDef {
  title: string
  description?: string
  fields: BriefFieldDef[]
}

export interface BriefTypeConfig {
  type: BriefType
  label: string
  shortLabel: string
  description: string
  badgeClass: string
  sections: BriefSectionDef[]
}

export const BRIEF_TYPE_CONFIGS: Record<BriefType, BriefTypeConfig> = {
  website: {
    type: "website",
    label: "Website Brief",
    shortLabel: "Website",
    description: "Business identity, design preferences, CMS/SSL setup, and functional scope.",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300",
    sections: [
      {
        title: "Client & Business Information",
        fields: [
          { key: "clientname", label: "Client Name", type: "text", required: true, placeholder: "e.g. J. Kathleen Love" },
          { key: "nameBus", label: "Business Name", type: "text", required: true, placeholder: "e.g. Kathleen Love Publishing" },
          { key: "email", label: "Client Email", type: "email", required: true, placeholder: "client@company.com" },
          { key: "phone", label: "Phone Number", type: "text", placeholder: "+1 (555) 000-0000" },
          { key: "busLogo", label: "Do you have a business logo?", type: "select", options: ["yes", "no"] },
          { key: "SloganBus", label: "Do you have a slogan?", type: "select", options: ["yes", "no"] },
          { key: "Sloganbrief", label: "Slogan Details", type: "text", placeholder: "Your company tagline", colSpan: 2 },
          { key: "webUrl", label: "Existing / Reference Website URL", type: "url", placeholder: "https://example.com" },
          { key: "cleintDate", label: "Client Date", type: "date" },
          { key: "clientSignature", label: "Client Signature", type: "text", placeholder: "Full name" },
          { key: "prjectDeadlineDate", label: "Project Deadline", type: "date" },
        ],
      },
      {
        title: "Purpose, Audience & Design",
        fields: [
          { key: "purposeWeb", label: "Purpose of Website", type: "textarea", placeholder: "Describe primary goals (lead gen, e-commerce, portfolio...)", colSpan: 2 },
          { key: "targetAudi", label: "Target Audience", type: "textarea", placeholder: "Demographics, locations, buyer profile", colSpan: 2 },
          { key: "colorPref", label: "Color Preferences?", type: "select", options: ["yes", "no"] },
          { key: "colorPrefbrief", label: "Preferred Colors / Palette", type: "text", placeholder: "e.g. Navy Blue, Warm Cream, Gold" },
          { key: "competitors", label: "Competitor / Inspiration Websites", type: "textarea", placeholder: "List 2-3 URLs you like or compete with", colSpan: 2 },
          { key: "card", label: "Accepted Payment Cards / Methods", type: "checkbox-group", options: ["Visa", "Mastercard", "American Express", "Discover", "PayPal"], colSpan: 2 },
        ],
      },
      {
        title: "Technical, Content & Manager Sign-Off",
        fields: [
          { key: "cms", label: "CMS Required?", type: "select", options: ["yes", "no"] },
          { key: "ssl_", label: "SSL Certificate Needed?", type: "select", options: ["yes", "no"] },
          { key: "platform", label: "Preferred Platform / Stack", type: "text", placeholder: "e.g. WordPress, Shopify, Next.js" },
          { key: "locked", label: "Locked Scope / Package", type: "text", placeholder: "Package or tier name" },
          { key: "requirement", label: "Required Pages & Sections", type: "textarea", placeholder: "Home, About, Services, Pricing, Blog, Contact...", colSpan: 2 },
          { key: "preferencesWeb", label: "Design & Layout Preferences", type: "textarea", placeholder: "Modern, minimal, editorial, dark/light mode...", colSpan: 2 },
          { key: "contentWeb", label: "Content Readiness", type: "textarea", placeholder: "Will client provide copy/images or need copywriting?", colSpan: 2 },
          { key: "api", label: "API / Third-Party Integrations", type: "textarea", placeholder: "Stripe, Zapier, HubSpot, Mailchimp...", colSpan: 2 },
          { key: "functional", label: "Functional Requirements", type: "textarea", placeholder: "Booking calendar, user portal, calculators...", colSpan: 2 },
          { key: "administration", label: "Administration / Back-Office Needs", type: "textarea", placeholder: "Admin roles, inventory, reporting...", colSpan: 2 },
          { key: "scope", label: "Project Scope Summary", type: "textarea", placeholder: "Deliverables & milestones", colSpan: 2 },
          { key: "idea", label: "Additional Ideas / Notes", type: "textarea", placeholder: "Any extra creative notes", colSpan: 2 },
          { key: "manager", label: "Project Manager", type: "text", placeholder: "Assigned PM name" },
          { key: "approve", label: "Approval Status", type: "text", placeholder: "Approved / Pending" },
          { key: "managerSignature", label: "Manager Signature", type: "text", placeholder: "Manager name" },
          { key: "managerDate", label: "Manager Sign-Off Date", type: "date" },
        ],
      },
    ],
  },
  logo: {
    type: "logo",
    label: "Logo Brief",
    shortLabel: "Logo",
    description: "Brand mark concept, style direction, symbols, and color palette.",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300",
    sections: [
      {
        title: "Company & Contact Details",
        fields: [
          { key: "company", label: "Company / Organization", type: "text", required: true, placeholder: "e.g. Sterling Logistics Group" },
          { key: "contact_person", label: "Contact Person", type: "text", required: true, placeholder: "e.g. Marcus Sterling" },
          { key: "email", label: "Email Address", type: "email", required: true, placeholder: "contact@company.com" },
          { key: "phone", label: "Phone Number", type: "text", placeholder: "+1 (555) 000-0000" },
          { key: "address", label: "Business Address", type: "text", placeholder: "City, State / Country" },
          { key: "webaddress", label: "Website Address", type: "url", placeholder: "https://company.com" },
        ],
      },
      {
        title: "Logo Identity & Creative Direction",
        fields: [
          { key: "company_name", label: "Exact Name on Logo", type: "text", required: true, placeholder: "Exact wordmark text" },
          { key: "slogan", label: "Tagline / Slogan (if any)", type: "text", placeholder: "Optional tagline under logo" },
          { key: "brief_overview", label: "Business Overview", type: "textarea", placeholder: "What does your company do?", colSpan: 2 },
          { key: "target", label: "Target Audience", type: "textarea", placeholder: "Who are your ideal customers?", colSpan: 2 },
          { key: "sort_of_style", label: "Preferred Style", type: "text", placeholder: "Minimalist, Monogram, Emblem, Wordmark, Abstract" },
          { key: "adjectives", label: "Brand Adjectives", type: "text", placeholder: "e.g. Bold, Trustworthy, Luxury, Tech" },
          { key: "logo_idea", label: "Specific Logo Idea / Concept", type: "textarea", placeholder: "Describe any visual ideas you already have", colSpan: 2 },
          { key: "symbols", label: "Symbols or Icons to Include", type: "text", placeholder: "e.g. Shield, Leaf, Compass" },
          { key: "color_preferences", label: "Color Preferences", type: "text", placeholder: "e.g. Cobalt Blue & Charcoal" },
          { key: "example", label: "Logo Examples (Select styles you like)", type: "logo-examples", colSpan: 2 },
          { key: "other_info", label: "Additional Notes", type: "textarea", placeholder: "Anything else the designer should know", colSpan: 2 },
        ],
      },
    ],
  },
  animation: {
    type: "animation",
    label: "Animation Brief",
    shortLabel: "Animation",
    description: "Explainer video duration, characters, voice-over, script points, and CTA.",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300",
    sections: [
      {
        title: "Contact & Company",
        fields: [
          { key: "primary_contact_name", label: "Primary Contact Name", type: "text", required: true, placeholder: "Full name" },
          { key: "secondary_contact_name", label: "Secondary Contact Name", type: "text", placeholder: "Optional backup contact" },
          { key: "company_name", label: "Company Name", type: "text", required: true, placeholder: "Company name" },
          { key: "primary_email", label: "Primary Email", type: "email", required: true, placeholder: "email@company.com" },
          { key: "secondary_email", label: "Secondary Email", type: "email", placeholder: "optional@company.com" },
          { key: "primary_phone", label: "Primary Phone", type: "text", placeholder: "+1 (555) 000-0000" },
          { key: "phone_alternate", label: "Alternate Phone", type: "text", placeholder: "+1 (555) 000-0000" },
          { key: "website_address", label: "Website Address", type: "url", placeholder: "https://company.com" },
          { key: "address", label: "Company Address", type: "textarea", placeholder: "Street, City, State, Country", colSpan: 2 },
        ],
      },
      {
        title: "Characters, Voice-Over & Script",
        fields: [
          { key: "purpose_of_video", label: "Purpose of Video", type: "textarea", placeholder: "Product explainer, ad creative, onboarding...", colSpan: 2 },
          { key: "video_duration", label: "Video Duration", type: "select", options: ["30 sec", "60 sec", "90 sec", "Other"] },
          { key: "character_height", label: "Character Style", type: "select", options: ["Tall", "Short"] },
          { key: "character_outfit", label: "Character Outfit", type: "text", placeholder: "Business casual, medical scrubs, etc." },
          { key: "character_skin_tone", label: "Character Skin Tone / Diversity", type: "text", placeholder: "Preferred representation" },
          { key: "character_other_details", label: "Other Character Details", type: "textarea", placeholder: "Hair, age, expressions...", colSpan: 2 },
          { key: "voice_over_type", label: "Voice-Over Style", type: "text", placeholder: "e.g. American Male, Warm Female" },
          { key: "english_only", label: "English Only?", type: "select", options: ["Yes", "No"] },
          { key: "other_languages", label: "Other Languages (if applicable)", type: "text", placeholder: "Spanish, French, etc." },
          { key: "video_shelf_life", label: "Expected Shelf Life", type: "select", options: ["One month", "3 month", "6 months", "1 year", "3 year", "Other"] },
          { key: "music_type", label: "Music Style", type: "checkbox-group", options: ["Upbeat Corporate", "Minimal Tech", "Cinematic", "Acoustic / Warm"], colSpan: 2 },
          { key: "music_examples", label: "Music Examples / Links", type: "textarea", placeholder: "Reference tracks or mood", colSpan: 2 },
          { key: "video_bullet_points", label: "Key Script Bullet Points", type: "textarea", placeholder: "List the 3-5 core messages to cover", colSpan: 2 },
          { key: "comparable_video", label: "Comparable Video Links", type: "textarea", placeholder: "YouTube / Vimeo URLs you like", colSpan: 2 },
          { key: "cta", label: "Include Call-to-Action (CTA)?", type: "select", options: ["Yes", "No"] },
          { key: "cta_details", label: "CTA Details / URL", type: "text", placeholder: "e.g. Visit pulsepay.co/demo" },
        ],
      },
      {
        title: "Social Links & Notes",
        fields: [
          { key: "facebook", label: "Facebook URL", type: "url", placeholder: "https://facebook.com/..." },
          { key: "linkedin", label: "LinkedIn URL", type: "url", placeholder: "https://linkedin.com/..." },
          { key: "youtube", label: "YouTube URL", type: "url", placeholder: "https://youtube.com/..." },
          { key: "instagram", label: "Instagram URL", type: "url", placeholder: "https://instagram.com/..." },
          { key: "other_information", label: "Other Information", type: "textarea", placeholder: "Any brand guide notes or reference links", colSpan: 2 },
        ],
      },
    ],
  },
  content: {
    type: "content",
    label: "Content Brief",
    shortLabel: "Content",
    description: "Website copywriting pages, brand tone, keywords, and buyer actions.",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300",
    sections: [
      {
        title: "Client & Business Summary",
        fields: [
          { key: "client_name", label: "Client Name", type: "text", required: true, placeholder: "Client full name" },
          { key: "contact_person", label: "Contact Person", type: "text", required: true, placeholder: "Primary contact" },
          { key: "email_address", label: "Email Address", type: "email", required: true, placeholder: "client@company.com" },
          { key: "phone_number", label: "Phone Number", type: "text", placeholder: "+1 (555) 000-0000" },
          { key: "industry", label: "Industry", type: "text", placeholder: "e.g. Healthcare, SaaS, Legal" },
          { key: "website_domain", label: "Website Domain", type: "url", placeholder: "https://example.com" },
          { key: "years_in_business_industry", label: "Years in Business / Industry", type: "text", placeholder: "e.g. 8 years", colSpan: 2 },
          { key: "business_summary", label: "Business Summary", type: "textarea", placeholder: "Overview of services and value proposition", colSpan: 2 },
          { key: "products_services", label: "Products / Services", type: "textarea", placeholder: "Core offerings to highlight", colSpan: 2 },
          { key: "business_competitors_differences", label: "How You Differ From Competitors", type: "textarea", placeholder: "Key differentiators", colSpan: 2 },
          { key: "product_service_clarification_contact", label: "Clarification Contact Details", type: "text", placeholder: "Who can writers contact for product details?", colSpan: 2 },
        ],
      },
      {
        title: "Audience, Pages & Keywords",
        fields: [
          { key: "ideal_customer", label: "Ideal Customer Profile", type: "textarea", placeholder: "Who is reading these pages?", colSpan: 2 },
          { key: "target_audience", label: "Target Audience Details", type: "textarea", placeholder: "Age, role, pain points", colSpan: 2 },
          { key: "desired_buyer_action", label: "Desired Buyer Action", type: "text", placeholder: "e.g. Book consultation, Request quote" },
          { key: "customer_locations", label: "Customer Locations", type: "text", placeholder: "Cities, states, or countries" },
          { key: "products_services_customer_relation", label: "How Services Help Customers", type: "textarea", placeholder: "Benefits and outcomes", colSpan: 2 },
          { key: "reader_visited_websites", label: "Websites Your Readers Visit", type: "textarea", placeholder: "Reference sites or publications", colSpan: 2 },
          { key: "reader_avoided_websites", label: "Websites / Styles to Avoid", type: "textarea", placeholder: "Tone or sites to steer clear of", colSpan: 2 },
          { key: "website_pages_to_be_written", label: "Pages to Be Written", type: "textarea", placeholder: "Home, About, Services, FAQ, Contact...", colSpan: 2 },
          { key: "specific_keywords", label: "Specific SEO Keywords", type: "textarea", placeholder: "Comma-separated target phrases", colSpan: 2 },
          { key: "definitely_want_to_include", label: "Must-Include Points", type: "textarea", placeholder: "Certifications, awards, guarantees...", colSpan: 2 },
          { key: "additional_website_inclusions", label: "Additional Inclusions / Notes", type: "textarea", placeholder: "Extra instructions for copywriters", colSpan: 2 },
        ],
      },
    ],
  },
  smm: {
    type: "smm",
    label: "SMM Brief",
    shortLabel: "SMM",
    description: "Social media platforms, target demographics, USP, and ad campaign goals.",
    badgeClass: "bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/60 dark:text-pink-300",
    sections: [
      {
        title: "Client & Business Overview",
        fields: [
          { key: "client_name", label: "Client Name", type: "text", required: true, placeholder: "Client full name" },
          { key: "company_business_name", label: "Business Name", type: "text", required: true, placeholder: "Business name" },
          { key: "business_email_address", label: "Business Email", type: "email", required: true, placeholder: "team@business.com" },
          { key: "business_phone_number", label: "Business Phone", type: "text", placeholder: "+1 (555) 000-0000" },
          { key: "project_name", label: "Campaign / Project Name", type: "text", placeholder: "e.g. Q1 Brand Awareness" },
          { key: "business_website_address", label: "Website Address", type: "url", placeholder: "https://business.com" },
          { key: "package_chosen_amount_paid", label: "Package & Budget", type: "text", placeholder: "e.g. Growth Social ($1,800/mo)" },
          { key: "project_duration", label: "Campaign Duration", type: "text", placeholder: "e.g. 3 Months" },
          { key: "business_location", label: "Business Location", type: "text", placeholder: "City, State" },
          { key: "business_working_hours", label: "Working Hours", type: "text", placeholder: "Mon-Fri 9am-6pm" },
          { key: "business_category_industry", label: "Business Category / Industry", type: "text", placeholder: "e.g. Coffee & Hospitality", colSpan: 2 },
          { key: "business_mailing_address", label: "Mailing Address", type: "textarea", placeholder: "Full street address", colSpan: 2 },
        ],
      },
      {
        title: "Objectives, Platforms & Audience Targeting",
        fields: [
          { key: "project_objectives", label: "Campaign Objectives", type: "checkbox-group", options: ["Brand Awareness", "Lead Generation", "Website Traffic", "Sales / Conversions", "Community Engagement"], colSpan: 2 },
          { key: "social_media_platforms", label: "Social Media Platforms", type: "checkbox-group", options: ["Instagram", "Facebook", "TikTok", "LinkedIn", "YouTube", "X / Twitter"], colSpan: 2 },
          { key: "target_audience", label: "Target Gender", type: "select", options: ["Both", "Male", "Female"] },
          { key: "target_locations", label: "Target Locations", type: "text", placeholder: "Cities, states, or countries" },
          { key: "age_bracket_minimum", label: "Min Age", type: "text", placeholder: "18" },
          { key: "age_bracket_maximum", label: "Max Age", type: "text", placeholder: "55" },
          { key: "search_terms_services", label: "Key Services & Search Terms", type: "textarea", placeholder: "Products/services to promote", colSpan: 2 },
          { key: "business_usp", label: "Unique Selling Proposition (USP)", type: "textarea", placeholder: "What makes this brand stand out?", colSpan: 2 },
          { key: "excluded_topics_websites_information_keywords", label: "Excluded Topics / Keywords", type: "textarea", placeholder: "Anything to avoid in posts/ads", colSpan: 2 },
          { key: "competitor_inspiration_pages", label: "Competitor / Inspiration Pages", type: "textarea", placeholder: "Links or handles of inspiration accounts", colSpan: 2 },
          { key: "additional_comments", label: "Additional Comments", type: "textarea", placeholder: "Extra notes for the social team", colSpan: 2 },
        ],
      },
    ],
  },
  seo: {
    type: "seo",
    label: "SEO Brief",
    shortLabel: "SEO",
    description: "Website age, target keywords, competitors, analytics access, and KPIs.",
    badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300",
    sections: [
      {
        title: "Website & Market Positioning",
        fields: [
          { key: "client_signature", label: "Client Name / Signature", type: "text", required: true, placeholder: "Full name" },
          { key: "email", label: "Contact Email", type: "email", required: true, placeholder: "client@company.com" },
          { key: "website_url", label: "Website URL", type: "url", required: true, placeholder: "https://example.com" },
          { key: "website_years", label: "Website Age", type: "text", placeholder: "e.g. 4 years" },
          { key: "countries_targeted", label: "Countries Targeted", type: "text", placeholder: "e.g. United States, Canada" },
          { key: "industries_targeted", label: "Industries Targeted", type: "text", placeholder: "e.g. SaaS, Legal, Healthcare" },
          { key: "business_about", label: "About the Business", type: "textarea", placeholder: "Products, services, and core positioning", colSpan: 2 },
          { key: "target_audience", label: "Target Audience", type: "textarea", placeholder: "Ideal organic visitors & buyers", colSpan: 2 },
          { key: "unique_value_proposition", label: "Unique Value Proposition", type: "textarea", placeholder: "Why clients choose you over competitors", colSpan: 2 },
        ],
      },
      {
        title: "Keywords, Campaigns & Team Access",
        fields: [
          { key: "target_keywords", label: "Target Keywords", type: "textarea", placeholder: "Primary search terms to rank for", colSpan: 2 },
          { key: "top_competitors", label: "Top Competitors", type: "textarea", placeholder: "Competitor domains", colSpan: 2 },
          { key: "business_goal", label: "Primary SEO Goal", type: "textarea", placeholder: "Organic traffic, qualified leads, local pack rankings...", colSpan: 2 },
          { key: "metrics_tracked", label: "Metrics Currently Tracked", type: "textarea", placeholder: "Organic sessions, form fills, phone calls...", colSpan: 2 },
          { key: "success_criteria", label: "Success Criteria", type: "textarea", placeholder: "How will success be measured at 90/180 days?", colSpan: 2 },
          { key: "current_conversion_rates", label: "Current Conversion Rates", type: "text", placeholder: "e.g. 2.5%" },
          { key: "report_frequency", label: "Reporting Frequency", type: "text", placeholder: "Monthly / Bi-weekly" },
          { key: "seo_activities_campaigns", label: "Previous SEO Campaigns?", type: "select", options: ["Yes", "No"] },
          { key: "pay_per_click_campaigns", label: "Running PPC Campaigns?", type: "select", options: ["Yes", "No"] },
          { key: "google_analytics_access", label: "Google Analytics Access?", type: "select", options: ["Yes", "No"] },
          { key: "company_email_access", label: "Company Email Access?", type: "select", options: ["Yes", "No"] },
          { key: "own_web_designers", label: "In-House Web Designers?", type: "select", options: ["Yes", "No"] },
          { key: "in_house_seo_specialists", label: "In-House SEO Specialists?", type: "select", options: ["Yes", "No"] },
          { key: "pool_of_copywriters", label: "In-House Copywriters?", type: "select", options: ["Yes", "No"] },
          { key: "own_web_developers", label: "In-House Web Developers?", type: "select", options: ["Yes", "No"] },
          { key: "facebook_link", label: "Facebook URL", type: "url", placeholder: "https://facebook.com/..." },
          { key: "twitter_link", label: "Twitter / X URL", type: "url", placeholder: "https://x.com/..." },
          { key: "instagram_link", label: "Instagram URL", type: "url", placeholder: "https://instagram.com/..." },
          { key: "linkedin_link", label: "LinkedIn URL", type: "url", placeholder: "https://linkedin.com/..." },
          { key: "youtube_link", label: "YouTube URL", type: "url", placeholder: "https://youtube.com/..." },
          { key: "expectations", label: "Expectations & Notes", type: "textarea", placeholder: "Timeline and deliverable expectations", colSpan: 2 },
        ],
      },
    ],
  },
}

export const BRIEF_TYPES_LIST: BriefTypeConfig[] = Object.values(BRIEF_TYPE_CONFIGS)
