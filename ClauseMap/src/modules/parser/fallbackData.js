export const DEMO_CONTRACT = {
  title: "Software as a Service Agreement",
  parties: ["Acme Corp (Provider)", "Client Inc (Customer)"],
  effectiveDate: "January 1, 2025",
  clauses: [
    {
      id: "c1",
      number: "1",
      title: "Definitions",
      category: "definitions",
      riskLevel: "low",
      parentId: null,
      children: [],
      relatedClauses: ["c2", "c6"],
      relationshipReasons: {
        "c2": "Defined terms like 'Services' and 'Authorized Users' directly govern the scope of the license grant",
        "c6": "Definitions of 'Subscription Fees' and 'Subscription Term' are foundational to payment obligations"
      },
      summary: "Establishes the key terms used throughout the agreement, including definitions for Services, Authorized Users, Subscription Fees, and other critical concepts.",
      content: "In this Agreement, the following terms shall have the meanings set forth below. \"Agreement\" means this Software as a Service Agreement, including all schedules and exhibits attached hereto. \"Authorized Users\" means the employees, contractors, and agents of Customer who are authorized by Customer to access and use the Services, subject to the maximum number of users specified in the applicable Order Form. \"Business Day\" means any day other than a Saturday, Sunday, or public holiday in the jurisdiction of the Provider's principal place of business. \"Confidential Information\" means all non-public information disclosed by either party to the other, whether orally, in writing, or by inspection, that is designated as confidential or that reasonably should be understood to be confidential given the nature of the information and the circumstances of disclosure. \"Customer Data\" means all data, content, and information submitted by Customer or its Authorized Users to the Services, including but not limited to text, images, documents, and personal data. \"Subscription Fees\" means the fees payable by Customer for access to and use of the Services as set forth in the applicable Order Form. \"Subscription Term\" means the initial term of this Agreement as specified in Section 7, together with any Renewal Periods. \"Renewal Period\" means each successive twelve-month period following the initial Subscription Term. \"Services\" means the cloud-based software application and related services provided by Provider as described in the applicable Order Form. \"Documentation\" means the user guides, help files, and technical documentation made available by Provider describing the features and functionality of the Services."
    },
    {
      id: "c2",
      number: "2",
      title: "Grant of License",
      category: "rights",
      riskLevel: "low",
      parentId: null,
      children: ["c2.1"],
      relatedClauses: ["c1", "c6", "c7"],
      relationshipReasons: {
        "c1": "License scope depends on defined terms like 'Authorized Users' and 'Services'",
        "c6": "License is conditional on payment of Subscription Fees",
        "c7": "License terminates when the Agreement terminates"
      },
      summary: "Grants the Customer a non-exclusive, non-transferable license to use the Services during the Subscription Term, subject to payment and usage restrictions.",
      content: "Subject to the terms and conditions of this Agreement and payment of all applicable Subscription Fees, Provider hereby grants to Customer a non-exclusive, non-transferable, non-sublicensable right to access and use the Services during the Subscription Term solely for Customer's internal business purposes. This license permits access by the number of Authorized Users specified in the applicable Order Form. Customer acknowledges that the Services are provided on a subscription basis and that Customer's rights to use the Services are limited to those expressly granted in this Section. All rights not expressly granted herein are reserved by Provider. The Services shall be accessed through a standard web browser or Provider's designated application, and Customer shall be responsible for maintaining compatible hardware and internet connectivity."
    },
    {
      id: "c2.1",
      number: "2.1",
      title: "Usage Restrictions",
      category: "obligations",
      riskLevel: "medium",
      parentId: "c2",
      children: [],
      relatedClauses: ["c2", "c9"],
      relationshipReasons: {
        "c2": "Sub-clause specifying restrictions on the license grant",
        "c9": "Violations of usage restrictions may trigger liability limitations"
      },
      summary: "Restricts how the Customer can use the Services, prohibiting reverse engineering, unauthorized access sharing, and competitive use.",
      content: "Customer shall not, and shall not permit any Authorized User or third party to: (a) copy, modify, or create derivative works based on the Services or any component thereof; (b) reverse engineer, disassemble, decompile, or otherwise attempt to discover the source code or underlying algorithms of the Services; (c) rent, lease, lend, sell, sublicense, or transfer access to the Services to any third party; (d) use the Services to build a competitive product or service, or copy any features, functions, or graphics of the Services; (e) remove, alter, or obscure any proprietary notices or labels on the Services; (f) use the Services in violation of any applicable law or regulation; or (g) exceed the number of Authorized Users specified in the applicable Order Form without prior written consent and payment of additional fees."
    },
    {
      id: "c3",
      number: "3",
      title: "Provider Obligations",
      category: "obligations",
      riskLevel: "low",
      parentId: null,
      children: [],
      relatedClauses: ["c4", "c10"],
      relationshipReasons: {
        "c4": "Provider and Customer obligations are reciprocal and interdependent",
        "c10": "Provider's data protection duties expand on general Provider obligations"
      },
      summary: "Sets out the Provider's obligations including maintaining 99.9% uptime, providing support, and keeping the platform secure.",
      content: "Provider shall use commercially reasonable efforts to make the Services available 99.9% of the time during each calendar month, excluding scheduled maintenance windows communicated to Customer at least 48 hours in advance. Provider shall provide Customer with reasonable technical support during Business Days via email and online ticketing system, with a target response time of four Business Days for critical issues and eight Business Days for non-critical issues. Provider shall maintain industry-standard security measures to protect Customer Data, including encryption in transit and at rest, regular security audits, and access controls. Provider shall promptly notify Customer of any security breach affecting Customer Data within 72 hours of discovery."
    },
    {
      id: "c4",
      number: "4",
      title: "Customer Obligations",
      category: "obligations",
      riskLevel: "medium",
      parentId: null,
      children: [],
      relatedClauses: ["c3", "c8"],
      relationshipReasons: {
        "c3": "Customer and Provider obligations are reciprocal and interdependent",
        "c8": "Customer's confidentiality obligations relate to proper use of the Services"
      },
      summary: "Defines the Customer's responsibilities including maintaining account security, ensuring data accuracy, and cooperating with the Provider.",
      content: "Customer shall be responsible for maintaining the confidentiality and security of all login credentials and account access associated with its use of the Services. Customer shall ensure that all information and data provided to the Services is accurate, lawful, and does not infringe the intellectual property rights of any third party. Customer shall promptly notify Provider of any unauthorized access to or use of the Services or any other breach of security. Customer shall use the Services in compliance with all applicable laws, regulations, and industry standards. Customer shall cooperate with Provider as reasonably necessary for Provider to perform its obligations under this Agreement, including providing timely access to Customer systems, personnel, and information as needed."
    },
    {
      id: "c5",
      number: "5",
      title: "Fees and Payment",
      category: "payment",
      riskLevel: "high",
      parentId: null,
      children: [],
      relatedClauses: ["c1", "c2", "c7"],
      relationshipReasons: {
        "c1": "Payment terms reference defined terms like 'Subscription Fees' and 'Subscription Term'",
        "c2": "License is conditional on payment of fees",
        "c7": "Non-payment may trigger termination rights"
      },
      summary: "Specifies payment terms including annual subscription fees payable in advance, late payment penalties of 1.5% monthly, and Provider's right to suspend for non-payment.",
      content: "Customer shall pay the Subscription Fees as specified in the applicable Order Form. Unless otherwise stated, all fees are quoted in United States Dollars and are payable annually in advance within thirty (30) days of the date of invoice. All fees are non-refundable except as expressly provided in this Agreement. Provider reserves the right to increase Subscription Fees upon renewal by providing at least sixty (60) days' written notice prior to the commencement of the applicable Renewal Period, provided that such increase shall not exceed ten percent (10%) of the then-current fees. Late payments shall accrue interest at the rate of 1.5% per month or the maximum rate permitted by applicable law, whichever is less. If Customer's account is more than thirty (30) days overdue, Provider may, without limiting its other rights and remedies, suspend Customer's access to the Services upon ten (10) days' written notice until such amounts are paid in full."
    },
    {
      id: "c6",
      number: "6",
      title: "Term and Termination",
      category: "termination",
      riskLevel: "high",
      parentId: null,
      children: [],
      relatedClauses: ["c1", "c2", "c5", "c9"],
      relationshipReasons: {
        "c1": "References defined 'Subscription Term' and 'Renewal Period'",
        "c2": "Termination ends the license grant",
        "c5": "Non-payment triggers termination rights",
        "c9": "Limitation of liability survives termination"
      },
      summary: "Establishes a 12-month initial term with automatic annual renewal unless 90 days' written notice is given. Either party may terminate for material breach with 30 days' cure period.",
      content: "This Agreement shall commence on the Effective Date and continue for an initial Subscription Term of twelve (12) months. Upon expiration of the initial Subscription Term, this Agreement shall automatically renew for successive Renewal Periods of twelve (12) months each, unless either party provides written notice of non-renewal at least ninety (90) days prior to the expiration of the then-current term. Either party may terminate this Agreement immediately upon written notice if the other party: (a) commits a material breach of this Agreement and fails to remedy such breach within thirty (30) days after receiving written notice thereof; (b) becomes insolvent, files for bankruptcy, or makes an assignment for the benefit of creditors; or (c) ceases to conduct business in the normal course. Upon termination or expiration, Customer's access to the Services shall immediately cease, and Provider shall make Customer Data available for export for a period of thirty (30) days following termination, after which Provider may delete Customer Data in accordance with its standard data retention policies."
    },
    {
      id: "c7",
      number: "7",
      title: "Confidentiality",
      category: "confidentiality",
      riskLevel: "medium",
      parentId: null,
      children: [],
      relatedClauses: ["c1", "c4", "c10"],
      relationshipReasons: {
        "c1": "References the definition of 'Confidential Information'",
        "c4": "Customer obligations include maintaining confidentiality",
        "c10": "Data protection extends confidentiality requirements to personal data"
      },
      summary: "Requires both parties to protect each other's Confidential Information using reasonable care and limits disclosure to those with a need to know.",
      content: "Each party (the \"Receiving Party\") agrees to hold in confidence all Confidential Information of the other party (the \"Disclosing Party\") and to use such Confidential Information only for the purposes of exercising its rights and performing its obligations under this Agreement. The Receiving Party shall protect the Disclosing Party's Confidential Information using the same degree of care it uses to protect its own confidential information of a similar nature, but in no event less than reasonable care. The Receiving Party may disclose Confidential Information only to its employees, contractors, and agents who have a need to know such information and who are bound by confidentiality obligations no less restrictive than those set forth herein. Confidential Information shall not include information that: (a) is or becomes publicly available without breach of this Agreement; (b) was known to the Receiving Party prior to disclosure; (c) is independently developed by the Receiving Party without use of the Confidential Information; or (d) is rightfully received from a third party without restriction on disclosure. These confidentiality obligations shall survive the termination or expiration of this Agreement for a period of three (3) years."
    },
    {
      id: "c8",
      number: "8",
      title: "Limitation of Liability",
      category: "liability",
      riskLevel: "high",
      parentId: null,
      children: [],
      relatedClauses: ["c5", "c6", "c2.1"],
      relationshipReasons: {
        "c5": "Caps liability related to fees paid",
        "c6": "Liability provisions survive termination",
        "c2.1": "Usage restriction violations may affect liability caps"
      },
      summary: "Caps each party's total liability at the amount of fees paid in the prior 12 months and excludes consequential, indirect, and punitive damages.",
      content: "TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL EITHER PARTY BE LIABLE TO THE OTHER PARTY FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS, REVENUE, DATA, OR BUSINESS OPPORTUNITY ARISING OUT OF OR RELATED TO THIS AGREEMENT, REGARDLESS OF WHETHER SUCH DAMAGES WERE FORESEEABLE AND WHETHER OR NOT THE PARTY HAS BEEN ADVISED OF THE POSSIBILITY OF SUCH DAMAGES. EACH PARTY'S TOTAL AGGREGATE LIABILITY ARISING OUT OF OR RELATED TO THIS AGREEMENT SHALL NOT EXCEED THE TOTAL AMOUNT OF SUBSCRIPTION FEES ACTUALLY PAID BY CUSTOMER TO PROVIDER DURING THE TWELVE (12) MONTH PERIOD IMMEDIATELY PRECEDING THE EVENT GIVING RISE TO THE CLAIM. THE LIMITATIONS SET FORTH IN THIS SECTION SHALL NOT APPLY TO: (A) A PARTY'S BREACH OF ITS CONFIDENTIALITY OBLIGATIONS; (B) A PARTY'S INDEMNIFICATION OBLIGATIONS; OR (C) CUSTOMER'S OBLIGATION TO PAY FEES DUE UNDER THIS AGREEMENT."
    },
    {
      id: "c9",
      number: "9",
      title: "Data Protection",
      category: "general",
      riskLevel: "medium",
      parentId: null,
      children: [],
      relatedClauses: ["c1", "c3", "c7"],
      relationshipReasons: {
        "c1": "References the definition of 'Customer Data'",
        "c3": "Extends Provider's obligations regarding data handling",
        "c7": "Data protection provisions complement confidentiality requirements"
      },
      summary: "Establishes data protection obligations including GDPR compliance, data processing agreement requirements, and Customer's ownership of their data.",
      content: "Provider shall process Customer Data only as necessary to provide the Services and in accordance with Customer's documented instructions. Customer retains all right, title, and interest in and to Customer Data. Provider shall implement and maintain appropriate technical and organizational measures to protect Customer Data against unauthorized access, loss, destruction, or alteration, in accordance with industry-standard security practices. To the extent that Provider processes any personal data on behalf of Customer within the meaning of applicable data protection laws (including but not limited to the General Data Protection Regulation), the parties shall enter into a Data Processing Agreement substantially in the form set forth in Schedule B. Provider shall promptly notify Customer if it receives any request from a data subject regarding Customer Data and shall assist Customer in responding to such requests to the extent required by applicable law. Provider shall not transfer Customer Data outside the country of origin without Customer's prior written consent and appropriate safeguards as required by applicable law."
    },
    {
      id: "c10",
      number: "10",
      title: "Dispute Resolution",
      category: "dispute",
      riskLevel: "low",
      parentId: null,
      children: [],
      relatedClauses: ["c8"],
      relationshipReasons: {
        "c8": "Dispute resolution mechanisms may be invoked when liability caps are challenged"
      },
      summary: "Requires good faith negotiation followed by binding arbitration for disputes, with the arbitration governed by the laws of New York.",
      content: "Any dispute, claim, or controversy arising out of or relating to this Agreement or the breach, termination, enforcement, interpretation, or validity thereof shall first be subject to good faith negotiation between the parties' senior management for a period of thirty (30) days following written notice of the dispute. If the dispute is not resolved through negotiation, it shall be finally settled by binding arbitration administered by the American Arbitration Association in accordance with its Commercial Arbitration Rules. The arbitration shall be conducted by a single arbitrator in New York, New York. The arbitrator's award shall be final and binding, and judgment on the award may be entered in any court of competent jurisdiction. Each party shall bear its own costs and attorneys' fees in connection with any arbitration, provided that the arbitrator may award costs and fees to the prevailing party if the arbitrator determines that the other party's claims or defenses were frivolous or brought in bad faith. This Agreement shall be governed by and construed in accordance with the laws of the State of New York, without regard to its conflict of laws principles. Notwithstanding the foregoing, either party may seek injunctive or other equitable relief in any court of competent jurisdiction to protect its intellectual property rights or Confidential Information."
    }
  ],
  definitions: [
    { term: "Agreement", definition: "This Software as a Service Agreement, including all schedules and exhibits attached hereto.", clauseId: "c1", relatedTerms: ["Services", "Subscription Term"] },
    { term: "Authorized Users", definition: "The employees, contractors, and agents of Customer who are authorized by Customer to access and use the Services, subject to the maximum number specified in the applicable Order Form.", clauseId: "c1", relatedTerms: ["Services", "Customer Data"] },
    { term: "Business Day", definition: "Any day other than a Saturday, Sunday, or public holiday in the jurisdiction of the Provider's principal place of business.", clauseId: "c1", relatedTerms: [] },
    { term: "Confidential Information", definition: "All non-public information disclosed by either party to the other, whether orally, in writing, or by inspection, that is designated as confidential or reasonably should be understood to be confidential.", clauseId: "c1", relatedTerms: ["Agreement", "Customer Data"] },
    { term: "Customer Data", definition: "All data, content, and information submitted by Customer or its Authorized Users to the Services, including text, images, documents, and personal data.", clauseId: "c1", relatedTerms: ["Authorized Users", "Services", "Confidential Information"] },
    { term: "Subscription Fees", definition: "The fees payable by Customer for access to and use of the Services as set forth in the applicable Order Form.", clauseId: "c1", relatedTerms: ["Services", "Subscription Term"] },
    { term: "Subscription Term", definition: "The initial term of this Agreement as specified in Section 7, together with any Renewal Periods.", clauseId: "c1", relatedTerms: ["Agreement", "Renewal Period"] },
    { term: "Renewal Period", definition: "Each successive twelve-month period following the initial Subscription Term.", clauseId: "c1", relatedTerms: ["Subscription Term"] },
    { term: "Services", definition: "The cloud-based software application and related services provided by Provider as described in the applicable Order Form.", clauseId: "c1", relatedTerms: ["Documentation", "Agreement", "Authorized Users"] },
    { term: "Documentation", definition: "The user guides, help files, and technical documentation made available by Provider describing the features and functionality of the Services.", clauseId: "c1", relatedTerms: ["Services"] }
  ],
  keyDates: [
    { date: "January 1, 2025", description: "Agreement effective date \u2014 start of initial Subscription Term" },
    { date: "October 3, 2025", description: "Deadline to provide 90-day non-renewal notice to prevent automatic renewal" },
    { date: "January 1, 2026", description: "End of initial Subscription Term / start of first Renewal Period (if not terminated)" },
    { date: "30 days from breach notice", description: "Cure period for material breach before termination rights arise" }
  ],
  criticalClauses: ["c5", "c6", "c8"]
};
