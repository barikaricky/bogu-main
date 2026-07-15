/* ═══════════════════════════════════════════════════════════════
   COMPREHENSIVE TEST & SCAN TEMPLATES
   Professional parameter templates for all lab tests and scans.
   Each template auto-populates when the test/scan type is selected.
   Lab scientists can add, remove, or edit any row.
   ═══════════════════════════════════════════════════════════════ */

/* ── HELPER: Auto-detect result status from a numeric value vs reference range ── */
export function autoDetectStatus(value, refRange) {
  if (!value || !refRange) return '';
  const num = parseFloat(value);
  if (isNaN(num)) return ''; // Can't auto-detect for non-numeric (e.g. "Positive")

  // Strip thousand-separating commas for numeric parsing (e.g. "10,000" → 10000)
  const stripCommas = (s) => parseFloat(String(s).replace(/,/g, ''));

  // Parse common formats: "4.0 - 11.0", "< 5,000", "> 1.0", "0 - 20"
  const dashMatch = refRange.match(/([\d.,]+)\s*[-–]\s*([\d.,]+)/);
  if (dashMatch) {
    const low = stripCommas(dashMatch[1]);
    const high = stripCommas(dashMatch[2]);
    if (num < low) return 'abnormal';
    if (num > high) return 'abnormal';
    return 'normal';
  }

  const ltMatch = refRange.match(/<\s*([\d.,]+)/);
  if (ltMatch) {
    return num < stripCommas(ltMatch[1]) ? 'normal' : 'abnormal';
  }

  const gtMatch = refRange.match(/>\s*([\d.,]+)/);
  if (gtMatch) {
    return num > stripCommas(gtMatch[1]) ? 'normal' : 'abnormal';
  }

  return '';
}

/* ═══════════════════════════════════════
   LAB TEST TEMPLATES
   Keyed by testCategory enum value
   ═══════════════════════════════════════ */
export const LAB_TEST_TEMPLATES = {

  /* ─── FBC and Serology for Female ─── */
  fbc_serology_female: {
    name: 'FBC AND SEROLOGY FOR FEMALE',
    parameters: [
      // ── HAEMATOLOGY / FULL BLOOD COUNT ──────────────────────────────
      { parameter: 'RED CELL COUNT', unit: '*10^6/ul', referenceRange: '3.5 - 5.5', hint: { low: 'Low red cell count — anaemia, blood loss, bone marrow suppression', high: 'Polycythaemia — dehydration or bone marrow disorder', normal: 'Normal red cell production' }},
      { parameter: 'HAEMOGLOBIN', unit: 'g/dl', referenceRange: '13 - 18', hint: { low: 'Anaemia — fatigue, pallor, shortness of breath', high: 'Polycythaemia — blood too thick', normal: 'Adequate haemoglobin level' }},
      { parameter: 'PCV', unit: '%', referenceRange: '36 - 54', hint: { low: 'Low packed cell volume — possible anaemia or blood loss', high: 'Elevated — dehydration or polycythaemia', normal: 'Normal proportion of red cells' }},
      { parameter: 'NEUTROPHILS', unit: '%', referenceRange: '45 - 70', hint: { low: 'Neutropenia — susceptible to bacterial infections', high: 'Neutrophilia — bacterial infection, stress, or inflammation', normal: 'Normal bacterial defence' }},
      { parameter: 'BASOPHILS', unit: '%', referenceRange: '0 - 1', hint: { low: 'Not clinically significant', high: 'Allergic reaction or myeloproliferative disorder', normal: 'Normal' }},
      { parameter: 'WHITE CELL COUNT', unit: 'x10^3/ul', referenceRange: '4 - 10', hint: { low: 'Leukopenia — weakened immune system, increased infection risk', high: 'Leukocytosis — body fighting infection or inflammation', normal: 'Immune system functioning normally' }},
      { parameter: 'LYMPHOCYTES', unit: '%', referenceRange: '20 - 40', hint: { low: 'Lymphopenia — viral infection or immune suppression', high: 'Lymphocytosis — viral infection, chronic inflammation', normal: 'Normal viral defence' }},
      { parameter: 'MONOCYTES', unit: '%', referenceRange: '2 - 15', hint: { low: 'Generally not clinically significant', high: 'Monocytosis — chronic infection or inflammation', normal: 'Normal' }},
      { parameter: 'PLATELET COUNT', unit: 'x10^3/ul', referenceRange: '150 - 400', hint: { low: 'Thrombocytopenia — easy bruising, prolonged bleeding', high: 'Thrombocytosis — increased clotting risk', normal: 'Normal clotting ability' }},
      { parameter: 'EOSINOPHYL', unit: '%', referenceRange: '1 - 6', hint: { low: 'Not clinically significant', high: 'Eosinophilia — allergies, parasitic infection, or asthma', normal: 'Normal' }},

      // ── COAGULATION & SEROLOGY — WIDAL (TITRE) ──────────────────────
      { parameter: 'WIDAL - Salmonella Typhi (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Typhoid fever (Salmonella Typhi O antigen)', normal: 'No significant Typhoid antibody titre' }},
      { parameter: 'WIDAL - Salmonella Typhi (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Typhoid fever (Salmonella Typhi H antigen)', normal: 'No significant Typhoid antibody titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi A (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid A infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi A (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid A infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi B (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid B infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi B (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid B infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi C (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid C infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi C (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid C infection', normal: 'No significant titre' }},

      // ── SEROLOGY ────────────────────────────────────────────
      { parameter: 'PREGNANCY TEST', unit: '', referenceRange: 'Negative', hint: { low: '', high: 'Positive — pregnancy detected (β-hCG present)', normal: 'Negative — no pregnancy detected' }},
      { parameter: 'VDRL', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — possible Syphilis; requires TPHA confirmation', normal: 'Non-Reactive (Negative for Syphilis)' }},
      { parameter: 'H. PYLORI', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — H. pylori infection; peptic ulcer disease risk; eradication therapy advised', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'HEPATITIS B (HBsAg)', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — active or chronic Hepatitis B infection', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'HEPATITIS C (Anti-HCV)', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — possible Hepatitis C exposure or infection', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'RETROVIRAL STATUS (HIV)', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — requires confirmatory Western Blot; initiate counselling', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'BLOOD GROUP', unit: '', referenceRange: '', hint: { low: '', high: '', normal: 'Blood group identified (A / B / AB / O ± Rh factor)' }},
      { parameter: 'HB GENOTYPE', unit: '', referenceRange: 'AA', hint: { low: '', high: 'SS = Sickle Cell Disease; SC = Sickle Cell-Haemoglobin C Disease; AS = Sickle Cell Trait (Carrier)', normal: 'AA = Normal Haemoglobin' }},
      { parameter: 'MALARIA PARASITE', unit: '', referenceRange: 'Not Seen', hint: { low: '', high: 'Malaria parasites detected — species and density to be specified', normal: 'No malaria parasites seen' }},
    ]
  },

  /* ─── FBC and Serology for Children ─── */
  fbc_serology_children: {
    name: 'FBC & SEROLOGY for Children',
    parameters: [
      // ── HAEMATOLOGY / FULL BLOOD COUNT ──────────────────────────────
      // Paediatric reference ranges (age-adjusted)
      { parameter: 'RED CELL COUNT', unit: '*10^6/ul', referenceRange: '3.5 - 5.5', hint: { low: 'Low red cell count — anaemia, blood loss, bone marrow suppression', high: 'Polycythaemia — dehydration or bone marrow disorder', normal: 'Normal red cell production' }},
      { parameter: 'HAEMOGLOBIN', unit: 'g/dl', referenceRange: '11.5 - 18', hint: { low: 'Anaemia — fatigue, pallor, poor growth in children', high: 'Polycythaemia — dehydration or bone marrow disorder', normal: 'Adequate haemoglobin for age' }},
      { parameter: 'PCV', unit: '%', referenceRange: '35 - 54', hint: { low: 'Low packed cell volume — possible anaemia or blood loss', high: 'Elevated — dehydration or polycythaemia', normal: 'Normal proportion of red cells' }},
      { parameter: 'NEUTROPHILS', unit: '%', referenceRange: '20 - 40', hint: { low: 'Neutropenia — susceptible to bacterial infections', high: 'Neutrophilia — bacterial infection, stress, or inflammation', normal: 'Normal bacterial defence' }},
      { parameter: 'BASOPHILS', unit: '%', referenceRange: '0 - 1', hint: { low: 'Not clinically significant', high: 'Allergic reaction or myeloproliferative disorder', normal: 'Normal' }},
      { parameter: 'WHITE CELL COUNT', unit: 'x10^3/ul', referenceRange: '6 - 18', hint: { low: 'Leukopenia — weakened immune system, increased infection risk', high: 'Leukocytosis — body fighting infection or inflammation', normal: 'Normal for child age' }},
      { parameter: 'LYMPHOCYTES', unit: '%', referenceRange: '40 - 70', hint: { low: 'Lymphopenia — viral infection or immune suppression', high: 'Lymphocytosis — physiological in young children; viral infection', normal: 'Normal — lymphocyte predominance is normal in children' }},
      { parameter: 'MONOCYTES', unit: '%', referenceRange: '2 - 15', hint: { low: 'Generally not clinically significant', high: 'Monocytosis — chronic infection or inflammation', normal: 'Normal' }},
      { parameter: 'PLATELET COUNT', unit: 'x10^3/ul', referenceRange: '150 - 400', hint: { low: 'Thrombocytopenia — easy bruising, prolonged bleeding', high: 'Thrombocytosis — increased clotting risk', normal: 'Normal clotting ability' }},
      { parameter: 'EOSINOPHYL', unit: '%', referenceRange: '1 - 6', hint: { low: 'Not clinically significant', high: 'Eosinophilia — allergies, parasitic infection, or asthma', normal: 'Normal' }},

      // ── COAGULATION & SEROLOGY — WIDAL (TITRE) ──────────────────────
      { parameter: 'WIDAL - Salmonella Typhi (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Typhoid fever (Salmonella Typhi O antigen)', normal: 'No significant Typhoid antibody titre' }},
      { parameter: 'WIDAL - Salmonella Typhi (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Typhoid fever (Salmonella Typhi H antigen)', normal: 'No significant Typhoid antibody titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi A (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid A infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi A (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid A infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi B (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid B infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi B (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid B infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi C (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid C infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi C (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid C infection', normal: 'No significant titre' }},

      // ── SEROLOGY ────────────────────────────────────────────────────
      // Input suggestions for qualitative tests: Positive / Negative / Reactive / Non-Reactive
      { parameter: 'PREGNANCY TEST', unit: '', referenceRange: 'Negative', hint: { low: '', high: 'Positive — β-hCG present', normal: 'Negative — not applicable for children or no pregnancy detected' }},
      { parameter: 'VDRL', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — possible Syphilis; requires TPHA confirmation', normal: 'Non-Reactive (Negative for Syphilis)' }},
      { parameter: 'H. PYLORI', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — H. pylori infection; eradication therapy advised', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'HEPATITIS B (HBsAg)', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — active or chronic Hepatitis B infection', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'HEPATITIS C (Anti-HCV)', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — possible Hepatitis C exposure or infection', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'RETROVIRAL STATUS (HIV)', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — requires confirmatory Western Blot; initiate counselling', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'BLOOD GROUP', unit: '', referenceRange: '', hint: { low: '', high: '', normal: 'Blood group identified (A / B / AB / O ± Rh factor)' }},
      { parameter: 'HB GENOTYPE', unit: '', referenceRange: 'AA', hint: { low: '', high: 'SS = Sickle Cell Disease; SC = Sickle Cell-Haemoglobin C Disease; AS = Sickle Cell Trait (Carrier)', normal: 'AA = Normal Haemoglobin' }},
      { parameter: 'MALARIA PARASITE', unit: '', referenceRange: 'Not Seen', hint: { low: '', high: 'Malaria parasites detected — species and density to be specified', normal: 'No malaria parasites seen' }},
    ]
  },

  /* ─── FBC for Men ─── */
  fbc_men: {
    name: 'FBC FOR MEN',
    parameters: [
      // ── HAEMATOLOGY / FULL BLOOD COUNT — MALE REFERENCE RANGES ─────
      { parameter: 'RED CELL COUNT', unit: '*10^6/ul', referenceRange: '3.5 - 5.5', hint: { low: 'Low red cell count — anaemia, blood loss, bone marrow suppression', high: 'Polycythaemia — dehydration or bone marrow disorder', normal: 'Normal red cell production' }},
      { parameter: 'HAEMOGLOBIN', unit: 'g/dl', referenceRange: '14 - 18', hint: { low: 'Anaemia — fatigue, pallor, shortness of breath in males', high: 'Polycythaemia — blood too thick, dehydration', normal: 'Adequate haemoglobin level for adult male' }},
      { parameter: 'PCV', unit: '%', referenceRange: '40 - 54', hint: { low: 'Low packed cell volume — possible anaemia or blood loss', high: 'Elevated — dehydration or polycythaemia', normal: 'Normal proportion of red cells for adult male' }},
      { parameter: 'NEUTROPHILS', unit: '%', referenceRange: '45 - 70', hint: { low: 'Neutropenia — susceptible to bacterial infections', high: 'Neutrophilia — bacterial infection, stress, or inflammation', normal: 'Normal bacterial defence' }},
      { parameter: 'BASOPHILS', unit: '%', referenceRange: '0 - 1', hint: { low: 'Not clinically significant', high: 'Allergic reaction or myeloproliferative disorder', normal: 'Normal' }},
      { parameter: 'WHITE CELL COUNT', unit: 'x10^3/ul', referenceRange: '4 - 10', hint: { low: 'Leukopenia — weakened immune system, increased infection risk', high: 'Leukocytosis — body fighting infection or inflammation', normal: 'Immune system functioning normally' }},
      { parameter: 'LYMPHOCYTES', unit: '%', referenceRange: '20 - 40', hint: { low: 'Lymphopenia — viral infection or immune suppression', high: 'Lymphocytosis — viral infection, chronic inflammation', normal: 'Normal viral defence' }},
      { parameter: 'MONOCYTES', unit: '%', referenceRange: '2 - 15', hint: { low: 'Generally not clinically significant', high: 'Monocytosis — chronic infection or inflammation', normal: 'Normal' }},
      { parameter: 'PLATELET COUNT', unit: 'x10^3/ul', referenceRange: '150 - 400', hint: { low: 'Thrombocytopenia — easy bruising, prolonged bleeding', high: 'Thrombocytosis — increased clotting risk', normal: 'Normal clotting ability' }},
      { parameter: 'EOSINOPHYL', unit: '%', referenceRange: '1 - 6', hint: { low: 'Not clinically significant', high: 'Eosinophilia — allergies, parasitic infection, or asthma', normal: 'Normal' }},
      // ── REMARKS ─────────────────────────────────────────────────────
      { parameter: 'COMMENT/REMARKS', unit: '', referenceRange: '', hint: { low: '', high: '', normal: 'General haematology comment or morphology note' }},
    ]
  },

  /* ─── Serology Forum ─── */
  serology_forum: {
    name: 'SEROLOGY FORUM',
    parameters: [
      // ── COAGULATION & SEROLOGY — WIDAL (TITRE) ──────────────────────
      { parameter: 'WIDAL - Salmonella Typhi (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Typhoid fever (Salmonella Typhi O antigen)', normal: 'No significant Typhoid antibody titre' }},
      { parameter: 'WIDAL - Salmonella Typhi (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Typhoid fever (Salmonella Typhi H antigen)', normal: 'No significant Typhoid antibody titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi A (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid A infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi A (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid A infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi B (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid B infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi B (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid B infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi C (O)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid C infection', normal: 'No significant titre' }},
      { parameter: 'WIDAL - Salmonella Paratyphi C (H)', unit: 'Titre', referenceRange: '< 1/80', hint: { low: 'Baseline — non-significant titre', high: 'Raised titre — possible Paratyphoid C infection', normal: 'No significant titre' }},

      // ── QUALITATIVE SEROLOGY ─────────────────────────────────────────
      // Input: Positive / Negative for pregnancy; values for PCV/HB; Reactive / Non-Reactive for others
      { parameter: 'PREGNANCY TEST', unit: '', referenceRange: 'Negative', hint: { low: '', high: 'Positive — β-hCG present; pregnancy detected', normal: 'Negative — no pregnancy detected' }},
      { parameter: 'PCV', unit: '%', referenceRange: '36 - 54', hint: { low: 'Low packed cell volume — anaemia or blood loss', high: 'Elevated — dehydration or polycythaemia', normal: 'Normal packed cell volume' }},
      { parameter: 'HB', unit: 'g/dl', referenceRange: '12 - 18', hint: { low: 'Anaemia — fatigue, pallor, shortness of breath', high: 'Polycythaemia — blood too thick', normal: 'Adequate haemoglobin level' }},
      { parameter: 'VDRL', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — possible Syphilis; requires TPHA confirmation', normal: 'Non-Reactive (Negative for Syphilis)' }},
      { parameter: 'H. PYLORI', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — H. pylori infection; peptic ulcer disease risk; eradication therapy advised', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'HEPATITIS B (HBsAg)', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — active or chronic Hepatitis B infection', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'HEPATITIS C (Anti-HCV)', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — possible Hepatitis C exposure or infection', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'RETROVIRAL STATUS (HIV)', unit: '', referenceRange: 'Non-Reactive', hint: { low: '', high: 'Reactive — requires confirmatory Western Blot; initiate counselling', normal: 'Non-Reactive (Negative)' }},
      { parameter: 'BLOOD GROUP', unit: '', referenceRange: '', hint: { low: '', high: '', normal: 'Blood group identified (A / B / AB / O ± Rh factor)' }},
      { parameter: 'HB GENOTYPE', unit: '', referenceRange: 'AA', hint: { low: '', high: 'SS = Sickle Cell Disease; SC = Sickle Cell-Haemoglobin C Disease; AS = Sickle Cell Trait (Carrier)', normal: 'AA = Normal Haemoglobin' }},
      { parameter: 'MALARIA PARASITE', unit: '', referenceRange: 'Not Seen', hint: { low: '', high: 'Malaria parasites detected — species and density to be specified', normal: 'No malaria parasites seen' }},
    ]
  },

  /* ─── Culture for Women ─── */
  culture_women: {
    name: 'CULTURE FOR WOMEN',
    parameters: [
      // ── URINALYSIS ──
      { parameter: 'APPEARANCE', unit: '', referenceRange: 'Clear / Pale Yellow', hint: { low: '', high: 'Turbid/Amber — infection, blood, or protein present', normal: 'Clear or pale yellow — normal' }},
      { parameter: 'PH', unit: '', referenceRange: '4.5 - 8.0', hint: { low: 'Acidic — metabolic acidosis, high protein diet', high: 'Alkaline — UTI, metabolic alkalosis', normal: 'Normal urine pH range' }},
      { parameter: 'SP. GR', unit: '', referenceRange: '1.010 - 1.030', hint: { low: 'Dilute urine — diabetes insipidus, overhydration', high: 'Concentrated — dehydration, SIADH', normal: 'Normal urine concentration' }},
      { parameter: 'GLUCOSE', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Glucosuria — diabetes mellitus or renal tubular dysfunction', normal: 'No glucose in urine' }},
      { parameter: 'ASCORBIC ACID', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'High ascorbic acid — may interfere with other dipstick results', normal: 'Negative' }},
      { parameter: 'KETONE', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Ketonuria — diabetic ketoacidosis, starvation, prolonged vomiting', normal: 'No ketones detected' }},
      { parameter: 'NITRITE', unit: '', referenceRange: 'Negative', hint: { low: '', high: 'Positive — gram-negative bacterial infection', normal: 'Negative — no nitrite-producing bacteria' }},
      { parameter: 'PROTEIN', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Proteinuria — kidney disease, pre-eclampsia, UTI', normal: 'No protein detected' }},
      { parameter: 'BILIRUBIN', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Bilirubinuria — liver disease, biliary obstruction', normal: 'Negative' }},
      { parameter: 'BLOOD', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Haematuria — UTI, kidney stones, trauma, glomerulonephritis', normal: 'No blood detected' }},
      { parameter: 'UROBILINOGEN', unit: '', referenceRange: 'Normal', hint: { low: 'Absent — biliary obstruction', high: 'Elevated — liver disease, haemolysis', normal: 'Normal urobilinogen level' }},
      { parameter: 'LEUCOCYTES', unit: '', referenceRange: 'Negative', hint: { low: '', high: 'Positive — pyuria; urinary tract infection', normal: 'Negative — no significant white cells' }},
      // ── URINE MICROSCOPY ──
      { parameter: 'URINE MICRO - PUS CELL', unit: '/hpf', referenceRange: '0 - 5', hint: { low: '', high: 'Pyuria — indicates UTI or urethral inflammation', normal: '0–5 per high power field — normal' }},
      { parameter: 'URINE MICRO - RBC', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Haematuria — UTI, kidney stones, trauma', normal: 'No red cells seen' }},
      { parameter: 'URINE MICRO - EPITHELIAL CELL', unit: '', referenceRange: 'NIL / Occasional', hint: { low: '', high: 'Many epithelial cells — vaginal contamination', normal: 'Occasional epithelial cells — normal' }},
      { parameter: 'YEAST CELL', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Yeast cells present — candidiasis; confirm with culture', normal: 'No yeast seen' }},
      { parameter: 'CASTS', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Casts present — renal tubular pathology (RBC casts = glomerulonephritis)', normal: 'No casts seen' }},
      { parameter: 'CRYSTALS', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Crystals present — kidney stone risk; type determines clinical significance', normal: 'No crystals seen' }},
      { parameter: 'URINE MICRO - BACTERIA', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Bacteria present — UTI; correlate with culture', normal: 'No bacteria seen' }},
      { parameter: 'URINE MICRO - OTHERS', unit: '', referenceRange: 'NIL', hint: { low: '', high: '', normal: 'No other significant findings' }},
      // ── HVS MICROSCOPY ──
      { parameter: 'HVS MICRO - PUS CELL', unit: '/hpf', referenceRange: '< 10', hint: { low: '', high: '>10/hpf — significant pyuria; suggests PID or cervicitis', normal: 'Fewer than 10 pus cells per field — normal' }},
      { parameter: 'HVS MICRO - EPITHELIAL CELL', unit: '', referenceRange: 'Occasional', hint: { low: '', high: 'Many — normal cervical shedding or exudate', normal: 'Occasional epithelial cells — normal' }},
      { parameter: 'HVS MICRO - RBC', unit: '/hpf', referenceRange: 'NIL', hint: { low: '', high: 'RBCs in HVS — bleeding, cervical pathology, or menstrual contamination', normal: 'No red blood cells seen' }},
      { parameter: 'HVS MICRO - PARASITE', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Parasites seen — Trichomonas or other organisms', normal: 'No parasites detected' }},
      { parameter: 'HVS MICRO - BACTERIA', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Bacteria present — vaginal infection; correlate with culture', normal: 'No significant bacteria seen' }},
      { parameter: 'HVS MICRO - YEAST', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Yeast present — Candida infection (vulvovaginal candidiasis)', normal: 'No yeast seen' }},
      { parameter: 'TRICOMONAS (T.V)', unit: '', referenceRange: 'NIL', hint: { low: '', high: 'Trichomonas vaginalis detected — STI; treat with metronidazole', normal: 'Not seen — no Trichomonas detected' }},
      { parameter: 'HVS MICRO - OTHERS', unit: '', referenceRange: 'NIL', hint: { low: '', high: '', normal: 'No other significant findings' }},
      // ── SENSITIVITY ──
      { parameter: 'GENTAMYCIN', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'RIFAMPICIN', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'SPARFLOXACIN', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'AMOXIL', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'ERYTHROMYCIN', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'STREPTOMYCIN', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'AUGMENTIN', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'CEFFEIZIDIME', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'LEVOFLOXACIN', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'CIPROFLOXACIN', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'DOXYCYCLINE', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'FLUCONOZOLE', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'SECHNIDAZOLE', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'AZITHROMYCIN', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      { parameter: 'ROCEPHIN', unit: '', referenceRange: '', hint: { low: '', high: 'R = Resistant', normal: '+++ = Sensitive, ++ = Moderate, +- = Weak Sensitive' }},
      // ── CULTURE ──
      { parameter: 'URINE CULTURE', unit: '', referenceRange: 'No Growth', hint: { low: '', high: 'Growth detected — identify organism; sensitivity guides antibiotic therapy', normal: 'No growth after 24hrs incubation at 37°C' }},
      { parameter: 'HVS CULTURE', unit: '', referenceRange: 'No Growth', hint: { low: '', high: 'Growth detected — identify organism and treat accordingly', normal: 'No growth after 24hrs incubation at 37°C' }},
    ]
  },

  /* ─── Other (empty template) ─── */
  other: {
    name: 'Custom Test',
    parameters: []
  },
};

/* ═══════════════════════════════════════
   SCAN TEMPLATES
   Keyed by scanType enum value
   ═══════════════════════════════════════ */
export const SCAN_TEMPLATES = {

  /* ─── Abdomino-Pelvic Scan ─── */
  abdominal_pelvic: {
    name: 'Abdomino-Pelvic Scan',
    measurements: [],
    // sections: per-organ structured input fields rendered in the UI
    sections: [
      {
        key: 'LIVER',
        label: 'LIVER',
        rows: 4,
        placeholder: 'e.g., The liver is normal in size with normal echotexture and uniform smooth outline...',
        default: 'The liver is normal in size with normal echotexture and uniform smooth outline. Parenchyma shows normal echogenicity. No obvious focal mass/lesion seen. Biliary and vascular channels appear normal.',
      },
      {
        key: 'GALL_BLADDER',
        label: 'GALL BLADDER',
        rows: 3,
        placeholder: 'e.g., The gall bladder shows normal wall thickness with anechoic lumen...',
        default: 'The gall bladder shows normal wall thickness with anechoic lumen. No sludge or calculus is seen.',
      },
      {
        key: 'SPLEEN_PANCREAS',
        label: 'SPLEEN/PANCREAS',
        rows: 2,
        placeholder: 'e.g., Are essentially normal.',
        default: 'Are essentially normal.',
      },
      {
        key: 'KIDNEYS',
        label: 'KIDNEYS',
        rows: 4,
        placeholder: 'e.g., Both kidneys show normal size and shape with uniform smooth outlines...',
        default: 'Both kidneys show normal size and shape with uniform smooth outlines. Renal capsule is intact. Renal parenchyma is normal and Sino-parenchymal differentiation is well preserved bilaterally. No obvious focal mass/calculus seen. The pelvi-calyceal system is not dilated.',
      },
      {
        key: 'GIT',
        label: 'G.I.T',
        rows: 3,
        placeholder: 'e.g., No unusual bowel gas echoes seen...',
        default: 'No unusual bowel gas echoes seen. Bowel loops have normal caliber and mural thickness with normal rhythmic peristaltic activity. No obvious intra-abdominal mass or lesion seen. No abnormal fluid collection. No obvious evidence of appendicitis seen at the moment.',
      },
      {
        key: 'AORTA',
        label: 'ABDOMINAL AORTA/I.V.C/RETROPERITONEAL SPACE',
        rows: 2,
        placeholder: 'e.g., No aneurysm or ectasia seen...',
        default: 'No aneurysm or ectasia seen. No para-aortic adenopathy is seen. No retroperitoneal mass or adenopathy.',
      },
      {
        key: 'URINARY_BLADDER',
        label: 'URINARY BLADDER',
        rows: 3,
        placeholder: 'e.g., Is uniformly filled with echo-free urine...',
        default: 'Is uniformly filled with echo-free urine. Its walls show normal uniform thickness and echogenicity. No calcification, calculus or mass is seen.',
      },
      {
        key: 'PELVIC',
        label: 'PELVIC',
        rows: 5,
        placeholder: 'e.g., The uterus is normal in size anteverted...',
        default: 'The uterus is normal in size anteverted with an AP diameter of [X]cm. Uterine outline is regular and the myometrium is homogeneous. No obvious mass is seen. The endometrial plate is normal. The midcavity is empty. Nil cyesis is seen. The cervix is normal and the internal OS is closed. The ovaries appear unremarkable. The adnexa is free.',
      },
      {
        key: 'ASSESSMENT',
        label: 'ASSESSMENT',
        rows: 3,
        placeholder: 'e.g., 1. Normal study\n2. No significant findings',
        default: '',
      },
    ],
    findingsTemplate: '',
  },

  /* ─── Obstetric Scan ─── */
  obstetric: {
    name: 'Obstetrics Scan',
    scanStyle: 'obstetric',
    measurements: [],
    sections: [
      { key: 'BPD', label: 'BIPARIETAL DIAMETER(BPD)', rows: 1, placeholder: 'e.g., 6.1CM', default: '' },
      { key: 'HC', label: 'HEAD CIRCUMFERENCE (HC)', rows: 1, placeholder: 'e.g., 2.19CM', default: '' },
      { key: 'AC', label: 'ABDOMINAL CIRCUMFERENCE(AC)', rows: 1, placeholder: 'e.g., 1.93CM', default: '' },
      { key: 'FL', label: 'FEMUR LENGTH(FL)', rows: 1, placeholder: 'e.g., 4.4CM', default: '' },
      { key: 'EGA', label: 'ESTIMATED GESTATIONAL AGE(EGA)', rows: 1, placeholder: 'e.g., 24WEEKS 2DAYS', default: '' },
      { key: 'EDD', label: 'ESTIMATED DELIVERY DATE (EDD)', rows: 1, placeholder: 'e.g., 23-06-2026(+/- 2WEEKS)', default: '' },
      { key: 'FETAL_CARDIAC', label: 'FETAL CARDIAC ACTIVITY', rows: 1, placeholder: 'e.g., PRESENT & REGULAR( FHR =140BPM)', default: 'PRESENT & REGULAR' },
      { key: 'FETAL_PRESENTATION', label: 'FETAL PRESENTATION/ LIE', rows: 1, placeholder: 'e.g., CEPHALIC/LONGITUDINAL', default: '' },
      { key: 'AMNIOTIC_FLUID', label: 'AMNIOTIC FLUID VOLUME', rows: 1, placeholder: 'e.g., ADEQUATE', default: 'ADEQUATE' },
      { key: 'FETAL_WEIGHT', label: 'FETAL WEIGHT', rows: 1, placeholder: 'e.g., 678G', default: '' },
      { key: 'PLACENTA_LOCATION', label: 'PLACENTA LOCATION', rows: 1, placeholder: 'e.g., POSTERIOR/NORMAL', default: '' },
      { key: 'PLACENTA_MATURITY', label: 'PLACENTA MATURITY', rows: 1, placeholder: 'e.g., GRADE I', default: '' },
      { key: 'FETAL_GENDER', label: 'FETAL GENDER', rows: 1, placeholder: 'e.g., XY / XX / NOT DETERMINED', default: '' },
      { key: 'GROSS_FETAL_ANOMALY', label: 'GROSS FETAL ANOMALY', rows: 1, placeholder: 'e.g., NIL', default: 'NIL' },
      { key: 'UTERINE_PELVIC_MASS', label: 'UTERINE/PELVIC MASS', rows: 1, placeholder: 'e.g., NIL', default: 'NIL' },
      { key: 'CERVIX', label: 'CERVIX', rows: 1, placeholder: 'e.g., NORMAL LENGTH/OS IS CLOSED', default: 'NORMAL LENGTH/OS IS CLOSED' },
      { key: 'SUMMARY', label: 'SUMMARY', rows: 2, placeholder: 'e.g., VIABLE SINGLETON GESTATION AT G.A 24WEEKS 2DAYS', default: '' },
    ],
    findingsTemplate: '',
  },

  /* ─── Abdominal Scan ─── */
  abdominal: {
    name: 'Abdominal Scan',
    measurements: [],
    sections: [
      {
        key: 'LIVER',
        label: 'LIVER',
        rows: 4,
        placeholder: 'e.g., The liver is normal in size with normal echotexture...',
        default: 'The liver is normal in size with normal echotexture and uniform smooth outline. Parenchyma shows normal echogenicity. No obvious focal mass/lesion seen. Biliary and vascular channels appear normal.',
      },
      {
        key: 'GALL_BLADDER',
        label: 'GALL BLADDER',
        rows: 3,
        placeholder: 'e.g., The gall bladder shows normal wall thickness with anechoic lumen...',
        default: 'The gall bladder shows normal wall thickness with anechoic lumen. No sludge or calculus is seen.',
      },
      {
        key: 'SPLEEN_PANCREAS',
        label: 'SPLEEN/PANCREAS',
        rows: 2,
        placeholder: 'e.g., Are essentially normal.',
        default: 'Are essentially normal.',
      },
      {
        key: 'KIDNEYS',
        label: 'KIDNEYS',
        rows: 4,
        placeholder: 'e.g., Both kidneys show normal size and shape with uniform smooth outlines...',
        default: 'Both kidneys show normal size and shape with uniform smooth outlines. Renal capsule is intact. Renal parenchyma is normal and Sino-parenchymal differentiation is well preserved bilaterally. No obvious focal mass/calculus seen. The pelvi-calyceal system is not dilated.',
      },
      {
        key: 'GIT',
        label: 'G.I.T',
        rows: 4,
        placeholder: 'e.g., The gastrium is intact. No unusual bowel gas echoes seen...',
        default: 'The gastrium is intact. No unusual bowel gas echoes seen. Bowel loops shows normal wall thickness with optimal peristaltic activity. No obvious intra-abdominal mass or lesion seen. No abnormal fluid collection. No obvious evidence of appendicitis seen at the moment.',
      },
      {
        key: 'AORTA',
        label: 'ABDOMINAL AORTA/I.V.C/RETROPERITONEAL SPACE',
        rows: 2,
        placeholder: 'e.g., No aneurysm or ectasia seen...',
        default: 'No aneurysm or ectasia seen. No para-aortic adenopathy is seen. No retroperitoneal mass or adenopathy.',
      },
      {
        key: 'URINARY_BLADDER',
        label: 'URINARY BLADDER',
        rows: 3,
        placeholder: 'e.g., Is uniformly filled with echo-free urine...',
        default: 'Is uniformly filled with echo-free urine. Its walls show normal uniform thickness and echogenicity. No calcification, calculus or mass is seen.',
      },
      {
        key: 'IMPRESSION',
        label: 'IMPRESSION',
        rows: 3,
        placeholder: 'e.g., NORMAL ABDOMINAL SCAN',
        default: 'NORMAL ABDOMINAL SCAN',
      },
    ],
    findingsTemplate: '',
  },

  /* ─── Pelvic Ultrasound ─── */
  pelvic: {
    name: 'Pelvic Scan',
    measurements: [],
    sections: [
      {
        key: 'UTERUS',
        label: 'UTERUS',
        rows: 4,
        placeholder: 'e.g., The uterus is normal in size anteverted with an AP diameter of...',
        default: 'The uterus is normal in size anteverted with an AP diameter of [X]cm. Uterine outline is regular and myometrium echotexture is homogenous. No obvious mass is seen.',
      },
      {
        key: 'ENDOMETRIUM',
        label: 'ENDOMETRUIM',
        rows: 3,
        placeholder: 'e.g., The endometrial plate is normal in thickness and echogenicity...',
        default: 'The endometrial plate is normal in thickness and echogenicity. The midcavity is empty. Nil evidence of cyesis.',
      },
      {
        key: 'CERVIX',
        label: 'CERVIX',
        rows: 3,
        placeholder: 'e.g., The cervix has normal size and outline with homogenous echotexture...',
        default: 'The cervix has normal size and outline with homogenous echotexture. No cervical mass/lesion is seen. The internal OS is closed.',
      },
      {
        key: 'OVARIES',
        label: 'OVARIES',
        rows: 2,
        placeholder: 'e.g., Both ovaries are unremarkable.',
        default: 'Both ovaries are unremarkable.',
      },
      {
        key: 'ADNEXA',
        label: 'ADNEXA/P.O.D',
        rows: 2,
        placeholder: 'e.g., The adnexa and P.O.D are free.',
        default: 'The adnexa and P.O.D are free.',
      },
      {
        key: 'URINARY_BLADDER',
        label: 'URINARY BLADDER',
        rows: 3,
        placeholder: 'e.g., Is uniformly filled with echo-free urine...',
        default: 'Is uniformly filled with echo-free urine. Its walls show normal uniform thickness. No calcification, calculus, or mass seen.',
      },
      {
        key: 'ASSESSMENT',
        label: 'ASSESSMENT',
        rows: 2,
        placeholder: 'e.g., NORMAL PELVIC SCAN',
        default: 'NORMAL PELVIC SCAN',
      },
    ],
    findingsTemplate: '',
  },

  /* ─── Follicular Tracking ─── */
  follicular_tracking: {
    name: 'Follicular Tracking / Monitoring',
    measurements: [
      { parameter: 'Endometrial Thickness', unit: 'mm', normalRange: '7 - 14' },
      { parameter: 'Right Ovary — Dominant Follicle', unit: 'mm', normalRange: '18 - 25 (mature)' },
      { parameter: 'Right Ovary — Other Follicles', unit: 'mm', normalRange: '' },
      { parameter: 'Left Ovary — Dominant Follicle', unit: 'mm', normalRange: '18 - 25 (mature)' },
      { parameter: 'Left Ovary — Other Follicles', unit: 'mm', normalRange: '' },
      { parameter: 'Ovulation Signs', unit: '', normalRange: 'Collapsed follicle / Free fluid' },
      { parameter: 'Pouch of Douglas Fluid', unit: '', normalRange: '' },
    ],
    findingsTemplate: `ENDOMETRIUM: Trilaminar/proliferative pattern, thickness: [X] mm.

RIGHT OVARY: Contains [X] follicle(s). Dominant follicle: [X] mm. [Mature / Not yet mature].

LEFT OVARY: Contains [X] follicle(s). Dominant follicle: [X] mm. [Mature / Not yet mature].

OVULATION STATUS: [No evidence of ovulation / Signs of recent ovulation (collapsed follicle, free fluid in POD)].

CYCLE DAY: [X].`,
  },

  /* ─── Breast Ultrasound ─── */
  breast: {
    name: 'Breast Ultrasound',
    measurements: [
      { parameter: 'Right Breast — Lesion Size', unit: 'mm', normalRange: 'No lesion' },
      { parameter: 'Right Breast — Lesion Location', unit: '', normalRange: '' },
      { parameter: 'Left Breast — Lesion Size', unit: 'mm', normalRange: 'No lesion' },
      { parameter: 'Left Breast — Lesion Location', unit: '', normalRange: '' },
      { parameter: 'Right Axillary Lymph Nodes', unit: 'mm', normalRange: '< 10' },
      { parameter: 'Left Axillary Lymph Nodes', unit: 'mm', normalRange: '< 10' },
      { parameter: 'BI-RADS Category', unit: '', normalRange: '1 - 6' },
    ],
    findingsTemplate: `RIGHT BREAST: Normal breast parenchyma. No focal mass, cyst, or architectural distortion. No skin thickening or nipple retraction.

LEFT BREAST: Normal breast parenchyma. No focal mass, cyst, or architectural distortion. No skin thickening or nipple retraction.

RIGHT AXILLA: No suspicious lymphadenopathy.

LEFT AXILLA: No suspicious lymphadenopathy.

BI-RADS: Category [1 - Normal / 2 - Benign / 3 - Probably Benign / 4 - Suspicious / 5 - Highly Suspicious / 6 - Known Malignancy].`,
  },

  /* ─── Thyroid Ultrasound ─── */
  thyroid: {
    name: 'Thyroid Ultrasound',
    measurements: [
      { parameter: 'Right Lobe (L x W x AP)', unit: 'cm', normalRange: '4-6 x 1.3-1.8 x 1.5-2.0' },
      { parameter: 'Right Lobe Volume', unit: 'mL', normalRange: '< 10' },
      { parameter: 'Left Lobe (L x W x AP)', unit: 'cm', normalRange: '4-6 x 1.3-1.8 x 1.5-2.0' },
      { parameter: 'Left Lobe Volume', unit: 'mL', normalRange: '< 10' },
      { parameter: 'Isthmus Thickness', unit: 'mm', normalRange: '< 5' },
      { parameter: 'Right Lobe Nodule Size', unit: 'mm', normalRange: 'No nodule' },
      { parameter: 'Left Lobe Nodule Size', unit: 'mm', normalRange: 'No nodule' },
      { parameter: 'Cervical Lymph Nodes', unit: '', normalRange: 'Not prominent' },
      { parameter: 'TI-RADS Category', unit: '', normalRange: '1 - 5' },
    ],
    findingsTemplate: `RIGHT LOBE: Normal size and echotexture. [No nodule / Nodule: X mm, description]. Vascularity: Normal.

LEFT LOBE: Normal size and echotexture. [No nodule / Nodule: X mm, description]. Vascularity: Normal.

ISTHMUS: Normal thickness. No nodule.

CERVICAL LYMPH NODES: Not prominent.

TI-RADS: Category [1 - Normal / 2 - Benign / 3 - Mildly Suspicious / 4 - Moderately Suspicious / 5 - Highly Suspicious].`,
  },

  /* ─── Prostate Ultrasound ─── */
  prostate: {
    name: 'Prostate Ultrasound',
    measurements: [
      { parameter: 'Prostate Length', unit: 'cm', normalRange: '3 - 4' },
      { parameter: 'Prostate Width', unit: 'cm', normalRange: '3 - 5' },
      { parameter: 'Prostate AP Diameter', unit: 'cm', normalRange: '2 - 3' },
      { parameter: 'Prostate Volume', unit: 'mL', normalRange: '< 30' },
      { parameter: 'Prostate Weight', unit: 'g', normalRange: '< 30' },
      { parameter: 'Seminal Vesicles', unit: '', normalRange: 'Normal' },
      { parameter: 'Post-Void Residual Volume', unit: 'mL', normalRange: '< 50' },
      { parameter: 'Bladder Wall Thickness', unit: 'mm', normalRange: '< 5' },
    ],
    findingsTemplate: `PROSTATE: [Normal size / Enlarged]. Volume: [X] mL. [Homogeneous echotexture / Heterogeneous areas noted]. [No focal lesion / Focal lesion at: description].

SEMINAL VESICLES: [Normal / Dilated / Not clearly visualised].

URINARY BLADDER: [Normal wall / Trabeculated wall]. [No mass / Intravesical mass noted].

POST-VOID RESIDUAL: [X] mL — [Normal / Significant — suggests outflow obstruction].`,
  },

  /* ─── Kidney / Renal Ultrasound ─── */
  kidney: {
    name: 'Kidney / Renal Ultrasound',
    measurements: [
      { parameter: 'Right Kidney Length', unit: 'cm', normalRange: '9 - 12' },
      { parameter: 'Right Kidney Width', unit: 'cm', normalRange: '4 - 5' },
      { parameter: 'Right Kidney Cortical Thickness', unit: 'mm', normalRange: '> 10' },
      { parameter: 'Right Kidney Stones', unit: '', normalRange: 'None' },
      { parameter: 'Left Kidney Length', unit: 'cm', normalRange: '9 - 12' },
      { parameter: 'Left Kidney Width', unit: 'cm', normalRange: '4 - 5' },
      { parameter: 'Left Kidney Cortical Thickness', unit: 'mm', normalRange: '> 10' },
      { parameter: 'Left Kidney Stones', unit: '', normalRange: 'None' },
      { parameter: 'Right Ureter', unit: '', normalRange: 'Not dilated' },
      { parameter: 'Left Ureter', unit: '', normalRange: 'Not dilated' },
      { parameter: 'Urinary Bladder', unit: '', normalRange: 'Normal' },
      { parameter: 'Post-Void Residual', unit: 'mL', normalRange: '< 50' },
    ],
    findingsTemplate: `RIGHT KIDNEY: Normal size and echopattern. Good corticomedullary differentiation. [No calculus / Calculus: X mm at location]. [No hydronephrosis / Hydronephrosis: mild/moderate/severe]. No mass.

LEFT KIDNEY: Normal size and echopattern. Good corticomedullary differentiation. [No calculus / Calculus: X mm at location]. [No hydronephrosis / Hydronephrosis: mild/moderate/severe]. No mass.

URETERS: Not dilated bilaterally.

URINARY BLADDER: Normal wall thickness. No calculus or mass.`,
  },

  /* ─── Liver Ultrasound ─── */
  liver: {
    name: 'Liver Ultrasound',
    measurements: [
      { parameter: 'Liver Span (MCL)', unit: 'cm', normalRange: '< 15' },
      { parameter: 'Liver Echotexture', unit: '', normalRange: 'Homogeneous' },
      { parameter: 'Portal Vein Diameter', unit: 'mm', normalRange: '< 13' },
      { parameter: 'Hepatic Vein Diameter', unit: 'mm', normalRange: '< 10' },
      { parameter: 'Common Bile Duct (CBD)', unit: 'mm', normalRange: '< 6' },
      { parameter: 'Intrahepatic Ducts', unit: '', normalRange: 'Not dilated' },
      { parameter: 'Focal Lesion', unit: '', normalRange: 'None' },
      { parameter: 'Gallbladder', unit: '', normalRange: 'Normal' },
      { parameter: 'Gallbladder Stones', unit: '', normalRange: 'None' },
      { parameter: 'Gallbladder Wall', unit: 'mm', normalRange: '< 3' },
      { parameter: 'Ascites', unit: '', normalRange: 'None' },
    ],
    findingsTemplate: `LIVER: [Normal size / Enlarged / Shrunken]. [Homogeneous / Coarsened / Increased] echotexture. [No focal lesion / Focal lesion: description]. Surface: [Smooth / Irregular]. Portal vein: [Normal / Dilated]. Hepatic veins: [Patent / Not well visualised].

GALLBLADDER: [Normally distended / Contracted / Wall thickened]. [No stones / Stones: number and size]. [No polyps / Polyp: X mm].

BILE DUCTS: CBD: [Normal / Dilated] — [X] mm. Intrahepatic ducts: [Not dilated / Dilated].

SPLEEN: [Normal / Enlarged] — [X] cm.

ASCITES: [None / Mild / Moderate / Massive].`,
  },

  /* ─── Scrotal Ultrasound ─── */
  scrotal: {
    name: 'Scrotal / Testicular Ultrasound',
    measurements: [
      { parameter: 'Right Testis (L x W x AP)', unit: 'cm', normalRange: '4-5 x 2-3 x 2-3' },
      { parameter: 'Right Testis Volume', unit: 'mL', normalRange: '12 - 30' },
      { parameter: 'Right Testis Echotexture', unit: '', normalRange: 'Homogeneous' },
      { parameter: 'Right Epididymal Head', unit: 'mm', normalRange: '< 12' },
      { parameter: 'Left Testis (L x W x AP)', unit: 'cm', normalRange: '4-5 x 2-3 x 2-3' },
      { parameter: 'Left Testis Volume', unit: 'mL', normalRange: '12 - 30' },
      { parameter: 'Left Testis Echotexture', unit: '', normalRange: 'Homogeneous' },
      { parameter: 'Left Epididymal Head', unit: 'mm', normalRange: '< 12' },
      { parameter: 'Right Hydrocele', unit: '', normalRange: 'None / Trace' },
      { parameter: 'Left Hydrocele', unit: '', normalRange: 'None / Trace' },
      { parameter: 'Varicocele', unit: '', normalRange: 'Not seen' },
      { parameter: 'Spermatic Cord', unit: '', normalRange: 'Normal' },
    ],
    findingsTemplate: `RIGHT TESTIS: Normal size, shape, and homogeneous echotexture. No focal mass or microcalcifications. Vascularity: Normal on colour Doppler.

RIGHT EPIDIDYMIS: Normal head, body, and tail. No cyst or swelling.

LEFT TESTIS: Normal size, shape, and homogeneous echotexture. No focal mass or microcalcifications. Vascularity: Normal on colour Doppler.

LEFT EPIDIDYMIS: Normal head, body, and tail. No cyst or swelling.

HYDROCELE: [None / Trace / Small / Moderate] bilateral.

VARICOCELE: [Not seen / Present — grade and side].

INGUINAL CANALS: Normal.`,
  },

  /* ─── Carotid Doppler Ultrasound ─── */
  carotid_doppler: {
    name: 'Carotid Doppler Ultrasound',
    measurements: [
      { parameter: 'Right CCA PSV', unit: 'cm/s', normalRange: '< 125' },
      { parameter: 'Right CCA EDV', unit: 'cm/s', normalRange: '< 40' },
      { parameter: 'Right ICA PSV', unit: 'cm/s', normalRange: '< 125' },
      { parameter: 'Right ICA EDV', unit: 'cm/s', normalRange: '< 40' },
      { parameter: 'Right ICA/CCA PSV Ratio', unit: '', normalRange: '< 2.0' },
      { parameter: 'Right IMT', unit: 'mm', normalRange: '< 1.0' },
      { parameter: 'Right Plaque', unit: '', normalRange: 'None' },
      { parameter: 'Left CCA PSV', unit: 'cm/s', normalRange: '< 125' },
      { parameter: 'Left CCA EDV', unit: 'cm/s', normalRange: '< 40' },
      { parameter: 'Left ICA PSV', unit: 'cm/s', normalRange: '< 125' },
      { parameter: 'Left ICA EDV', unit: 'cm/s', normalRange: '< 40' },
      { parameter: 'Left ICA/CCA PSV Ratio', unit: '', normalRange: '< 2.0' },
      { parameter: 'Left IMT', unit: 'mm', normalRange: '< 1.0' },
      { parameter: 'Left Plaque', unit: '', normalRange: 'None' },
      { parameter: 'Vertebral Arteries Flow', unit: '', normalRange: 'Antegrade bilateral' },
    ],
    findingsTemplate: `RIGHT COMMON CAROTID ARTERY (CCA): Normal calibre and flow pattern. IMT: [X] mm — [Normal / Thickened]. No plaque.

RIGHT INTERNAL CAROTID ARTERY (ICA): Patent, normal flow velocities. No haemodynamically significant stenosis. PSV: [X] cm/s.

RIGHT EXTERNAL CAROTID ARTERY (ECA): Patent, normal flow.

LEFT COMMON CAROTID ARTERY (CCA): Normal calibre and flow pattern. IMT: [X] mm — [Normal / Thickened]. No plaque.

LEFT INTERNAL CAROTID ARTERY (ICA): Patent, normal flow velocities. No haemodynamically significant stenosis. PSV: [X] cm/s.

LEFT EXTERNAL CAROTID ARTERY (ECA): Patent, normal flow.

VERTEBRAL ARTERIES: [Antegrade / Reversed] flow bilaterally.

STENOSIS GRADING (2026 SRU Criteria):
- Normal: ICA PSV < 125 cm/s
- < 50% stenosis: ICA PSV < 125 cm/s with plaque
- 50-69%: ICA PSV 125-230 cm/s
- ≥ 70%: ICA PSV > 230 cm/s
- Near occlusion: Variable, string sign
- Total occlusion: No flow detected`,
  },

  /* ─── Musculoskeletal Ultrasound ─── */
  musculoskeletal: {
    name: 'Musculoskeletal (MSK) Ultrasound',
    measurements: [
      { parameter: 'Region Examined', unit: '', normalRange: '' },
      { parameter: 'Tendon Thickness', unit: 'mm', normalRange: 'Varies by tendon' },
      { parameter: 'Tendon Echotexture', unit: '', normalRange: 'Fibrillar pattern' },
      { parameter: 'Joint Effusion', unit: 'mm', normalRange: 'None / Minimal' },
      { parameter: 'Synovial Thickening', unit: 'mm', normalRange: '< 2' },
      { parameter: 'Bursal Fluid', unit: 'mm', normalRange: 'None' },
      { parameter: 'Mass / Lesion Size', unit: 'mm', normalRange: 'None' },
      { parameter: 'Power Doppler Activity', unit: '', normalRange: 'None' },
      { parameter: 'Contralateral Comparison', unit: '', normalRange: 'Symmetrical' },
    ],
    findingsTemplate: `REGION: [Shoulder / Elbow / Wrist / Hip / Knee / Ankle] — [Right / Left / Bilateral].

TENDONS: [Normal fibrillar echotexture / Tendinopathy: thickened, hypoechoic, loss of fibrillar pattern]. [No tear / Partial tear: X mm / Complete tear: X mm gap].

JOINT: [No effusion / Effusion: X mm]. [No synovial thickening / Synovitis: X mm with Doppler activity grade X].

BURSAE: [Normal / Bursitis: X mm fluid collection].

SOFT TISSUES: [Normal / Abnormality: description].

BONES: Cortical surfaces [smooth / irregular — erosion].

POWER DOPPLER: [Grade 0: absent / Grade 1: minimal / Grade 2: moderate / Grade 3: marked].`,
  },

  /* ─── Other (empty template) ─── */
  other: {
    name: 'Custom Scan',
    measurements: [],
    findingsTemplate: '',
  },
};


/* ═══════════════════════════════════════════════════════════════════════════
   AUTO-CONCLUSION GENERATOR
   Analyses filled result rows and produces a professional medical summary.
   The scientist can always edit/refine the generated text.
   ═══════════════════════════════════════════════════════════════════════════ */

/**
 * Classify a numeric value against a reference range.
 * Returns { direction: 'low'|'high'|'normal'|'unknown', severity: 'mild'|'moderate'|'severe'|'' }
 */
function classifyValue(value, refRange) {
  const num = parseFloat(value);
  if (isNaN(num) || !refRange) return { direction: 'unknown', severity: '' };

  // Strip thousand-separating commas (e.g. "10,000" → 10000)
  const stripCommas = (s) => parseFloat(String(s).replace(/,/g, ''));

  const dashMatch = refRange.match(/([\d.,]+)\s*[-–]\s*([\d.,]+)/);
  if (dashMatch) {
    const low = stripCommas(dashMatch[1]);
    const high = stripCommas(dashMatch[2]);
    const range = high - low;
    if (num < low) {
      const deviation = (low - num) / (range || 1);
      const severity = deviation > 0.5 ? 'severe' : deviation > 0.2 ? 'moderate' : 'mild';
      return { direction: 'low', severity };
    }
    if (num > high) {
      const deviation = (num - high) / (range || 1);
      const severity = deviation > 0.5 ? 'severe' : deviation > 0.2 ? 'moderate' : 'mild';
      return { direction: 'high', severity };
    }
    return { direction: 'normal', severity: '' };
  }

  const ltMatch = refRange.match(/<\s*([\d.,]+)/);
  if (ltMatch) {
    const limit = stripCommas(ltMatch[1]);
    if (num >= limit) {
      const deviation = (num - limit) / (limit || 1);
      const severity = deviation > 0.5 ? 'severe' : deviation > 0.2 ? 'moderate' : 'mild';
      return { direction: 'high', severity };
    }
    return { direction: 'normal', severity: '' };
  }

  const gtMatch = refRange.match(/>\s*([\d.,]+)/);
  if (gtMatch) {
    const limit = stripCommas(gtMatch[1]);
    if (num < limit) {
      const deviation = (limit - num) / (limit || 1);
      const severity = deviation > 0.5 ? 'severe' : deviation > 0.2 ? 'moderate' : 'mild';
      return { direction: 'low', severity };
    }
    return { direction: 'normal', severity: '' };
  }

  return { direction: 'unknown', severity: '' };
}

/**
 * Check if a non-numeric value suggests an abnormal finding.
 * Common lab patterns: "Positive", "Reactive", "Present", "Seen", etc.
 */
function isQualitativeAbnormal(value, refRange) {
  if (!value || !refRange) return false;
  const v = value.trim().toLowerCase();
  const r = refRange.trim().toLowerCase();
  // Normal qualitative values
  const normalTerms = ['negative', 'non-reactive', 'not seen', 'nil', 'none', 'normal', 'clear',
    'absent', 'no growth', 'normal flora', 'adequate'];
  const abnormalTerms = ['positive', 'reactive', 'present', 'seen', 'detected', 'cloudy',
    'turbid', 'growth', 'abnormal', 'elevated'];

  // If value matches the expected reference, it's normal
  if (v === r) return false;
  // If ref is a "normal" term and value is something else
  if (normalTerms.some(t => r.includes(t)) && !normalTerms.some(t => v.includes(t))) return true;
  // If value explicitly looks abnormal
  if (abnormalTerms.some(t => v.includes(t)) && normalTerms.some(t => r.includes(t))) return true;
  return false;
}

/**
 * Generate a professional result summary / conclusion from filled results.
 * @param {Array} results - Array of { parameter, value, unit, referenceRange, status, hint }
 * @param {string} testCategory - The test category key (e.g. 'fbc_serology_female')
 * @returns {string} A professional summary with abnormal findings listed, or all-normal statement.
 */
export function generateResultConclusion(results, testCategory) {
  if (!results || results.length === 0) return '';

  const filled = results.filter(r => r.parameter?.trim() && r.value?.trim());
  if (filled.length === 0) return '';

  const template = LAB_TEST_TEMPLATES[testCategory];
  const testName = template?.name || 'Investigation';

  const normalParams = [];
  const abnormalFindings = [];
  const criticalFindings = [];
  const unknownStatus = [];

  filled.forEach(row => {
    const { parameter, value, unit, referenceRange, status, hint } = row;
    const num = parseFloat(value);
    const isNumeric = !isNaN(num);

    // Determine effective status
    let effectiveStatus = status;
    if (!effectiveStatus && isNumeric) {
      const cls = classifyValue(value, referenceRange);
      if (cls.direction === 'low' || cls.direction === 'high') effectiveStatus = 'abnormal';
      else if (cls.direction === 'normal') effectiveStatus = 'normal';
    }
    if (!effectiveStatus && !isNumeric) {
      if (isQualitativeAbnormal(value, referenceRange)) effectiveStatus = 'abnormal';
      else if (referenceRange) effectiveStatus = 'normal';
    }

    if (effectiveStatus === 'critical') {
      const cls = isNumeric ? classifyValue(value, referenceRange) : { direction: 'unknown', severity: 'severe' };
      let hintText = '';
      if (hint) {
        if (cls.direction === 'low') hintText = hint.low || hint.high || '';
        else if (cls.direction === 'high') hintText = hint.high || hint.low || '';
        else hintText = hint.high || hint.low || '';
      }
      criticalFindings.push({
        parameter, value, unit, referenceRange,
        direction: cls.direction, severity: cls.severity,
        interpretation: hintText
      });
    } else if (effectiveStatus === 'abnormal') {
      const cls = isNumeric ? classifyValue(value, referenceRange) : { direction: 'unknown', severity: '' };
      let hintText = '';
      if (hint) {
        if (cls.direction === 'low') hintText = hint.low || '';
        else if (cls.direction === 'high') hintText = hint.high || '';
        else hintText = hint.high || hint.low || '';
      }
      abnormalFindings.push({
        parameter, value, unit, referenceRange,
        direction: cls.direction, severity: cls.severity,
        interpretation: hintText
      });
    } else if (effectiveStatus === 'normal') {
      normalParams.push(parameter);
    } else {
      unknownStatus.push(parameter);
    }
  });

  // Build conclusion text
  const lines = [];

  // Header line
  lines.push(`${testName} — Result Summary`);
  lines.push('');

  // All-normal case
  if (criticalFindings.length === 0 && abnormalFindings.length === 0) {
    if (normalParams.length === filled.length) {
      lines.push(`All ${filled.length} parameters investigated are within normal reference ranges.`);
      lines.push('No significant abnormality detected.');
      lines.push('');
      lines.push('Clinical correlation is advised as appropriate.');
    } else {
      lines.push(`${normalParams.length} of ${filled.length} parameters are within normal limits.`);
      if (unknownStatus.length > 0) {
        lines.push(`${unknownStatus.length} parameter(s) require manual status verification: ${unknownStatus.join(', ')}.`);
      }
      lines.push('');
      lines.push('Clinical correlation is advised.');
    }
    return lines.join('\n');
  }

  // Mixed results — summarise normal first
  const totalAbnormal = criticalFindings.length + abnormalFindings.length;
  if (normalParams.length > 0) {
    lines.push(`${normalParams.length} of ${filled.length} parameters are within normal reference ranges.`);
  }
  lines.push(`${totalAbnormal} abnormal finding(s) noted as follows:`);
  lines.push('');

  // Critical findings first
  if (criticalFindings.length > 0) {
    lines.push('CRITICAL FINDINGS:');
    criticalFindings.forEach(f => {
      const valStr = f.unit ? `${f.value} ${f.unit}` : f.value;
      const dirLabel = f.direction === 'low' ? '↓ Below' : f.direction === 'high' ? '↑ Above' : '⚠ Outside';
      const refStr = f.referenceRange ? ` (Ref: ${f.referenceRange})` : '';
      lines.push(`• ${f.parameter}: ${valStr} — ${dirLabel} reference range${refStr}`);
      if (f.interpretation) {
        lines.push(`  Clinical significance: ${f.interpretation}`);
      }
    });
    lines.push('');
  }

  // Abnormal findings
  if (abnormalFindings.length > 0) {
    lines.push('ABNORMAL FINDINGS:');
    abnormalFindings.forEach(f => {
      const valStr = f.unit ? `${f.value} ${f.unit}` : f.value;
      const dirLabel = f.direction === 'low' ? '↓ Below' : f.direction === 'high' ? '↑ Above' : '⚠ Outside';
      const severityLabel = f.severity ? ` [${f.severity}]` : '';
      const refStr = f.referenceRange ? ` (Ref: ${f.referenceRange})` : '';
      lines.push(`• ${f.parameter}: ${valStr} — ${dirLabel} reference range${severityLabel}${refStr}`);
      if (f.interpretation) {
        lines.push(`  Clinical significance: ${f.interpretation}`);
      }
    });
    lines.push('');
  }

  // Closing
  if (criticalFindings.length > 0) {
    lines.push('⚠ URGENT: Critical value(s) detected. Immediate clinical review and intervention recommended.');
  }
  lines.push('Clinical correlation with patient history and presentation is advised.');
  if (totalAbnormal > 0) {
    lines.push('Repeat investigation may be warranted as clinically indicated.');
  }

  return lines.join('\n');
}
