ALTER TABLE "review_details"
  ADD CONSTRAINT "review_details_question_category_check" CHECK (
    (
      "category" = 'MAINTENANCE'
      AND "question" IN (
        'MAINTENANCE_RESPONSE',
        'REPAIR_QUALITY',
        'EMERGENCY_RESPONSE',
        'COMMUNICATION'
      )
    )
    OR (
      "category" = 'UNIT_CONDITION'
      AND "question" IN (
        'PESTS',
        'MOLD_OR_MOISTURE',
        'PLUMBING',
        'HEATING',
        'ELECTRICAL',
        'APPLIANCES',
        'WINDOWS_AND_INSULATION'
      )
    )
    OR (
      "category" = 'FINANCIAL'
      AND "question" IN (
        'SECURITY_DEPOSIT_RETURN',
        'SURPRISE_CHARGES',
        'UTILITY_ACCURACY',
        'APPLICATION_FEES',
        'LATE_FEES',
        'MOVE_OUT_CHARGES'
      )
    )
    OR (
      "category" = 'LEASE_AND_MANAGEMENT'
      AND "question" IN (
        'LISTING_ACCURACY',
        'ENTRY_NOTICE',
        'SUBLETTING_POLICY',
        'ROOMMATE_REPLACEMENT',
        'LEASE_CLARITY',
        'RENEWAL_PROCESS'
      )
    )
    OR (
      "category" = 'STUDENT_LIVING'
      AND "question" IN (
        'NOISE',
        'LAUNDRY_RELIABILITY',
        'INTERNET_RELIABILITY',
        'CELLULAR_RECEPTION',
        'SUMMER_SUBLETTING',
        'PACKAGE_SECURITY',
        'BICYCLE_STORAGE'
      )
    )
  );
