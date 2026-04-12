import { CaseResult, ConferenceVote, OpinionDraft } from '@/types';

const trumpVBarbaraVotes: ConferenceVote[] = [
  {
    justiceId: 'roberts',
    vote: 'affirm',
    confidence: 0.8,
    reasoning: 'Wong Kim Ark is deeply embedded precedent. The institutional costs of overturning 125 years of settled citizenship law far outweigh any originalist arguments for reinterpretation. The executive order exceeds presidential authority.',
    keyPrecedents: ['United States v. Wong Kim Ark (1898)'],
    wantsToWriteSeparately: false,
  },
  {
    justiceId: 'thomas',
    vote: 'reverse',
    confidence: 0.7,
    reasoning: 'The original public meaning of "subject to the jurisdiction thereof" at the time of ratification excluded persons not owing complete allegiance. Wong Kim Ark was wrongly decided and should be reconsidered.',
    keyPrecedents: ['Elk v. Wilkins (1884)'],
    wantsToWriteSeparately: true,
    separateWritingReason: 'To provide a comprehensive originalist analysis of the Citizenship Clause that the majority declines to engage with.',
  },
  {
    justiceId: 'alito',
    vote: 'reverse',
    confidence: 0.6,
    reasoning: 'The textual and historical evidence supports a narrower reading of "subject to the jurisdiction thereof." The practical implications of unlimited birthright citizenship were not contemplated by the framers of the Fourteenth Amendment.',
    keyPrecedents: ['Elk v. Wilkins (1884)'],
    wantsToWriteSeparately: false,
  },
  {
    justiceId: 'sotomayor',
    vote: 'affirm',
    confidence: 0.95,
    reasoning: 'This is not a close case. Millions of Americans\' citizenship depends on the settled understanding of the Fourteenth Amendment. The human consequences of reversing course would be catastrophic.',
    keyPrecedents: ['United States v. Wong Kim Ark (1898)', 'Plyler v. Doe (1982)'],
    wantsToWriteSeparately: true,
    separateWritingReason: 'To emphasize the real-world impact on families and communities that the legal analysis must not ignore.',
  },
  {
    justiceId: 'kagan',
    vote: 'affirm',
    confidence: 0.9,
    reasoning: 'The text is clear, the precedent is clear, and the reliance interests are overwhelming. There is no principled basis for the revisionist reading petitioner advances.',
    keyPrecedents: ['United States v. Wong Kim Ark (1898)'],
    wantsToWriteSeparately: false,
  },
  {
    justiceId: 'gorsuch',
    vote: 'affirm',
    confidence: 0.65,
    reasoning: 'While the originalist arguments are not frivolous, the text "born... and subject to the jurisdiction thereof" most naturally encompasses persons born here who are subject to our laws. The executive order is constitutionally problematic regardless.',
    keyPrecedents: ['United States v. Wong Kim Ark (1898)'],
    wantsToWriteSeparately: true,
    separateWritingReason: 'To address the separation of powers issues with the executive order that the majority opinion does not fully explore.',
  },
  {
    justiceId: 'kavanaugh',
    vote: 'affirm',
    confidence: 0.75,
    reasoning: 'Applying a three-part framework: (1) the text favors respondent, (2) precedent strongly favors respondent, (3) reliance interests are extraordinary. All three factors point to affirmance.',
    keyPrecedents: ['United States v. Wong Kim Ark (1898)'],
    wantsToWriteSeparately: false,
  },
  {
    justiceId: 'barrett',
    vote: 'affirm',
    confidence: 0.7,
    reasoning: 'The original public meaning, while contested, most likely supports the broad reading of the Citizenship Clause. The historical evidence from ratification is mixed but on balance supports the current understanding.',
    keyPrecedents: ['United States v. Wong Kim Ark (1898)'],
    wantsToWriteSeparately: true,
    separateWritingReason: 'To engage with the originalist methodology more rigorously than the majority and explain why it ultimately supports the same result.',
  },
  {
    justiceId: 'jackson',
    vote: 'affirm',
    confidence: 0.95,
    reasoning: 'The Fourteenth Amendment was a transformative guarantee of equality. Reading it to exclude a class of children born on American soil based on their parents\' status contradicts its core purpose and history.',
    keyPrecedents: ['United States v. Wong Kim Ark (1898)', 'Plyler v. Doe (1982)'],
    wantsToWriteSeparately: false,
  },
];

const trumpVBarbaraOpinions: OpinionDraft[] = [
  {
    type: 'majority',
    authorId: 'roberts',
    joinedBy: ['kagan', 'kavanaugh', 'jackson'],
    syllabus: 'The Fourteenth Amendment\'s Citizenship Clause guarantees citizenship to all persons born in the United States and subject to its jurisdiction. This Court\'s precedent in Wong Kim Ark established this principle over a century ago, and nothing in the text, history, or structure of the Amendment justifies departure from that settled understanding.',
    text: `CHIEF JUSTICE ROBERTS delivered the opinion of the Court.

The Fourteenth Amendment provides that "All persons born or naturalized in the United States, and subject to the jurisdiction thereof, are citizens of the United States and of the State wherein they reside." The question in this case is whether that guarantee extends to children born in the United States to parents who are not lawfully present. We hold that it does.

I

[Facts of the case omitted for brevity — would detail the executive order and lower court proceedings]

II

This Court addressed a closely analogous question more than a century ago. In United States v. Wong Kim Ark, 169 U.S. 649 (1898), we held that a child born in San Francisco to Chinese parents who were permanent residents was a citizen of the United States under the Fourteenth Amendment.

The Government asks us to overrule Wong Kim Ark or to distinguish it. We decline to do either.

III

The text of the Citizenship Clause speaks in sweeping terms: "All persons born... in the United States, and subject to the jurisdiction thereof." The word "all" is not typically a term of limitation. The phrase "subject to the jurisdiction thereof" has a well-understood meaning — it excludes only children of foreign diplomats and children of enemy forces engaged in hostile occupation. See Wong Kim Ark, 169 U.S., at 682.

The Government\'s reading would require "subject to the jurisdiction thereof" to mean "subject to the complete allegiance of the United States." But that reading finds little support in the text, which speaks of jurisdiction — the power to prescribe and enforce law — not allegiance.

IV

Even if the textual question were closer than we believe it to be, the reliance interests here would counsel strongly against the Government\'s position. Millions of Americans have lived their entire lives as citizens under the settled understanding of the Fourteenth Amendment. The disruption that would flow from upending that understanding is difficult to overstate.

The judgment of the Court of Appeals is affirmed.

It is so ordered.`,
  },
  {
    type: 'concurrence',
    authorId: 'gorsuch',
    joinedBy: [],
    text: `JUSTICE GORSUCH, concurring.

I join the Court's opinion in full but write separately to address an issue it does not reach: the separation of powers problem at the heart of this case.

Whatever the Fourteenth Amendment may or may not require, it is emphatically not the province of the Executive to redefine constitutional terms by decree. The Citizenship Clause is not a statute susceptible to agency interpretation. It is a constitutional command. No executive order can amend the Constitution.

The Government's position effectively asks us to hold that the President may, by proclamation, alter the scope of a constitutional guarantee. That proposition is antithetical to our constitutional structure. The Constitution belongs to "We the People" — not to any single branch of government.`,
  },
  {
    type: 'concurrence',
    authorId: 'sotomayor',
    joinedBy: ['jackson'],
    text: `JUSTICE SOTOMAYOR, concurring.

I join the Court's opinion, which correctly applies settled precedent. I write separately because the Court's analysis, while legally sufficient, does not fully convey what is at stake.

Behind the legal abstractions in this case are real people — children who have known no country but this one, who pledge allegiance to this flag, who are as American as any of us. The Government asks us to tell these children that the Constitution's promise does not extend to them because of circumstances entirely beyond their control.

The Fourteenth Amendment was born from this Nation's bloodiest conflict, forged in the determination that never again would American law treat a class of persons born on our soil as anything less than full citizens. To read that Amendment as the Government suggests would be to betray its deepest purpose.`,
  },
  {
    type: 'concurrence',
    authorId: 'barrett',
    joinedBy: [],
    text: `JUSTICE BARRETT, concurring.

I join the Court's opinion and write separately to explain why I believe the original public meaning of the Citizenship Clause supports the Court's result.

The Government presents a serious originalist argument. The phrase "subject to the jurisdiction thereof" was debated during ratification, and some framers expressed views that could support a narrower reading. But taking the evidence as a whole — the text, the ratification debates, the contemporaneous legal commentary, and the early practice — I conclude that the better originalist reading supports the broad interpretation the Court adopts today.

The Citizenship Clause was understood, at the time of its ratification, to constitutionalize the common-law rule of jus soli — citizenship by birth on the soil — subject to narrow exceptions. See Wong Kim Ark, 169 U.S., at 674-675.`,
  },
  {
    type: 'dissent',
    authorId: 'thomas',
    joinedBy: ['alito'],
    text: `JUSTICE THOMAS, dissenting.

The Court today declines to engage seriously with the original meaning of the Fourteenth Amendment's Citizenship Clause. I respectfully dissent.

I

The Citizenship Clause provides that "All persons born or naturalized in the United States, and subject to the jurisdiction thereof, are citizens." The critical phrase is "subject to the jurisdiction thereof." If those words are to have any meaning independent of birth on U.S. soil, they must require something more than mere physical presence.

At the time of the Fourteenth Amendment's ratification in 1868, the phrase "subject to the jurisdiction" was understood to require a relationship of allegiance between the individual and the sovereign. See Elk v. Wilkins, 112 U.S. 94 (1884).

II

The majority relies heavily on Wong Kim Ark. But that decision, while long-standing, was wrong the day it was decided. The Court in Wong Kim Ark failed to grapple seriously with the original meaning of "subject to the jurisdiction thereof," instead importing English common-law principles that the Fourteenth Amendment's framers deliberately departed from.

Stare decisis does not require us to perpetuate error. See Dobbs v. Jackson Women's Health Organization, 597 U.S. 215 (2022). When a prior decision is "demonstrably erroneous," this Court has both the power and the duty to correct it.

III

I would hold that "subject to the jurisdiction thereof" requires complete allegiance to the United States, a condition not met by persons who are unlawfully present and owe primary allegiance to a foreign sovereign. I respectfully dissent.`,
  },
];

export const mockResults: Record<string, CaseResult> = {
  'trump-v-barbara': {
    caseId: 'trump-v-barbara',
    votes: trumpVBarbaraVotes,
    majorityDirection: 'affirm',
    opinions: trumpVBarbaraOpinions,
    majorityAuthor: 'roberts',
    dissentAuthor: 'thomas',
  },
  'state-v-tech': {
    caseId: 'state-v-tech',
    votes: [
      { justiceId: 'roberts', vote: 'reverse', confidence: 0.75, reasoning: 'Platforms exercise protected editorial judgment under the First Amendment.', keyPrecedents: ['Miami Herald v. Tornillo'], wantsToWriteSeparately: false },
      { justiceId: 'thomas', vote: 'affirm', confidence: 0.7, reasoning: 'Large platforms function as common carriers and can be regulated accordingly.', keyPrecedents: ['PruneYard v. Robins'], wantsToWriteSeparately: true, separateWritingReason: 'To develop the common carrier framework.' },
      { justiceId: 'alito', vote: 'affirm', confidence: 0.65, reasoning: 'The market dominance of these platforms justifies state regulation.', keyPrecedents: ['PruneYard v. Robins'], wantsToWriteSeparately: false },
      { justiceId: 'sotomayor', vote: 'reverse', confidence: 0.8, reasoning: 'Compelled speech is compelled speech, regardless of the medium.', keyPrecedents: ['Miami Herald v. Tornillo'], wantsToWriteSeparately: false },
      { justiceId: 'kagan', vote: 'reverse', confidence: 0.85, reasoning: 'The First Amendment protects editorial discretion. A newspaper analogy is apt.', keyPrecedents: ['Miami Herald v. Tornillo'], wantsToWriteSeparately: true, separateWritingReason: 'To address the common carrier argument directly.' },
      { justiceId: 'gorsuch', vote: 'affirm', confidence: 0.55, reasoning: 'The historical common carrier doctrine may apply to dominant platforms.', keyPrecedents: ['PruneYard v. Robins'], wantsToWriteSeparately: true, separateWritingReason: 'To explore the historical limits.' },
      { justiceId: 'kavanaugh', vote: 'reverse', confidence: 0.7, reasoning: 'Applying the three-part framework, platforms are more like newspapers than utilities.', keyPrecedents: ['Miami Herald v. Tornillo'], wantsToWriteSeparately: false },
      { justiceId: 'barrett', vote: 'reverse', confidence: 0.75, reasoning: 'The original meaning of the First Amendment protects editorial choices.', keyPrecedents: ['Miami Herald v. Tornillo'], wantsToWriteSeparately: false },
      { justiceId: 'jackson', vote: 'reverse', confidence: 0.7, reasoning: 'Compelled hosting of content is a form of compelled speech.', keyPrecedents: ['Miami Herald v. Tornillo'], wantsToWriteSeparately: false },
    ],
    majorityDirection: 'reverse',
    opinions: [
      {
        type: 'majority',
        authorId: 'kagan',
        joinedBy: ['roberts', 'sotomayor', 'kavanaugh', 'barrett', 'jackson'],
        syllabus: 'State laws compelling social media platforms to host user content without editorial discretion violate the First Amendment. Platforms\' content moderation decisions constitute protected editorial judgment.',
        text: 'JUSTICE KAGAN delivered the opinion of the Court.\n\nTexas tells social media platforms that they may not remove posts based on the views expressed in them. The First Amendment tells Texas that it may not do that.\n\n[Full opinion text would be generated by the LLM pipeline]',
      },
      {
        type: 'dissent',
        authorId: 'thomas',
        joinedBy: ['alito', 'gorsuch'],
        text: 'JUSTICE THOMAS, dissenting.\n\nThe Court today holds that the most powerful speech platforms in human history are immune from the regulations that have historically applied to dominant communications networks. I disagree.\n\n[Full dissent text would be generated by the LLM pipeline]',
      },
    ],
    majorityAuthor: 'kagan',
    dissentAuthor: 'thomas',
  },
  'epa-v-industry': {
    caseId: 'epa-v-industry',
    votes: [
      { justiceId: 'roberts', vote: 'reverse', confidence: 0.8, reasoning: 'The major questions doctrine applies. EPA needs clear congressional authorization for rules of this magnitude.', keyPrecedents: ['West Virginia v. EPA'], wantsToWriteSeparately: false },
      { justiceId: 'thomas', vote: 'reverse', confidence: 0.9, reasoning: 'Agency power must derive from clear congressional delegation. The nondelegation doctrine should be reinvigorated.', keyPrecedents: ['West Virginia v. EPA'], wantsToWriteSeparately: true, separateWritingReason: 'To argue for reviving the nondelegation doctrine.' },
      { justiceId: 'alito', vote: 'reverse', confidence: 0.85, reasoning: 'The economic impact of these regulations demands clear congressional authorization.', keyPrecedents: ['West Virginia v. EPA'], wantsToWriteSeparately: false },
      { justiceId: 'sotomayor', vote: 'affirm', confidence: 0.85, reasoning: 'The Clean Air Act authorizes exactly what EPA is doing. The major questions doctrine cannot be used to nullify existing statutory authority.', keyPrecedents: ['Massachusetts v. EPA'], wantsToWriteSeparately: true, separateWritingReason: 'To address the dangers of the expanding major questions doctrine.' },
      { justiceId: 'kagan', vote: 'affirm', confidence: 0.9, reasoning: 'Congress gave EPA broad authority. The Court is substituting its policy preferences for Congress\'s choices.', keyPrecedents: ['Massachusetts v. EPA'], wantsToWriteSeparately: false },
      { justiceId: 'gorsuch', vote: 'reverse', confidence: 0.85, reasoning: 'When agencies claim transformative authority from vague statutory terms, clear congressional authorization is essential.', keyPrecedents: ['West Virginia v. EPA'], wantsToWriteSeparately: true, separateWritingReason: 'To elaborate on the structural constitutional basis for the major questions doctrine.' },
      { justiceId: 'kavanaugh', vote: 'reverse', confidence: 0.75, reasoning: 'Under the framework from West Virginia v. EPA, this rule qualifies as a major question requiring clear congressional authorization.', keyPrecedents: ['West Virginia v. EPA', 'Loper Bright v. Raimondo'], wantsToWriteSeparately: false },
      { justiceId: 'barrett', vote: 'reverse', confidence: 0.7, reasoning: 'The statutory text does not clearly authorize the scope of regulation EPA claims.', keyPrecedents: ['West Virginia v. EPA'], wantsToWriteSeparately: false },
      { justiceId: 'jackson', vote: 'affirm', confidence: 0.9, reasoning: 'The Court continues to strip agencies of the tools Congress gave them to address urgent problems. The major questions doctrine has no basis in the constitutional text.', keyPrecedents: ['Massachusetts v. EPA'], wantsToWriteSeparately: false },
    ],
    majorityDirection: 'reverse',
    opinions: [
      {
        type: 'majority',
        authorId: 'roberts',
        joinedBy: ['thomas', 'alito', 'gorsuch', 'kavanaugh', 'barrett'],
        syllabus: 'The EPA\'s emissions rule constitutes a major question requiring clear congressional authorization. The Clean Air Act does not clearly authorize regulations of this economic and political significance.',
        text: 'CHIEF JUSTICE ROBERTS delivered the opinion of the Court.\n\nIn West Virginia v. EPA, we recognized that agencies asserting highly consequential regulatory authority must point to clear congressional authorization. EPA\'s new rule cannot clear that bar.\n\n[Full opinion text would be generated by the LLM pipeline]',
      },
      {
        type: 'dissent',
        authorId: 'kagan',
        joinedBy: ['sotomayor', 'jackson'],
        text: 'JUSTICE KAGAN, dissenting.\n\nThe Court once again wields a made-up doctrine to strip the government of power Congress gave it to address the most pressing issue of our time. Whatever else might be said about the major questions doctrine, it has no basis in the statutory text, the Constitution, or common sense.\n\n[Full dissent text would be generated by the LLM pipeline]',
      },
    ],
    majorityAuthor: 'roberts',
    dissentAuthor: 'kagan',
  },
};

export function getMockResult(caseId: string): CaseResult | undefined {
  return mockResults[caseId];
}
