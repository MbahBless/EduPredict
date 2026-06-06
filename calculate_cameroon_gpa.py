# -*- coding: utf-8 -*-
"""
Cameroon LMD Academic Credit System GPA & Grade Mapper.
Maps Continuous Assessment (CA, 30%) and Examination (70%) scores to the
4.0 Grade Point (GP) scale, letter grade, status classification, and academic hazard standing.
"""

def calculate_cameroon_gpa(ca_score: float, exam_score: float) -> dict:
    """
    Calculate the combined LMD weighted score and map it to the Cameroonian 4.0 GPA scale.
    
    Formula:
        Total Score (%) = (CA Score * 0.3) + (Exam Score * 0.7)
        Rounded to one decimal place.
        
    Cameroonian LMD Grading & GPA Classification Limits:
        [80.0 - 100.0] -> GP 4.0 | A  | Excellent
        [70.0 - 79.9]  -> GP 3.5 | B+ | Very Good
        [60.0 - 69.9]  -> GP 3.0 | B  | Good
        [55.0 - 59.9]  -> GP 2.5 | C+ | Fairly Good
        [50.0 - 54.9]  -> GP 2.0 | C  | Satisfactory (Minimum GPA base passing requirement)
        [45.0 - 49.9]  -> GP 1.5 | D+ | Weak (At Academic Risk / Conditional Pass)
        [40.0 - 44.9]  -> GP 1.0 | D  | Very Weak (At Academic Risk / Conditional Pass)
        [0.0  - 39.9]  -> GP 0.0 | F  | Fail (At Academic Risk)
        
    Args:
        ca_score (float): Continuous assessment marks (out of 100).
        exam_score (float): Written examination marks (out of 100).
        
    Returns:
        dict: Containing the following items:
            - "predicted_total_mark" (float): Weighted combination of CA and Exam.
            - "grade_point" (float): Score on the 4.0 scale.
            - "letter_grade" (str): Categorical designation (A to F).
            - "academic_status" (str): Literal standing classification.
            - "at_risk" (bool): True if the grade point is below the 2.0 threshold.
    """
    # Constrain inputs to the logical 0-100 range
    ca = max(0.0, min(100.0, float(ca_score)))
    exam = max(0.0, min(100.0, float(exam_score)))
    
    # Calculate weighted total according to LMD composition
    total_mark = round((ca * 0.30) + (exam * 0.70), 1)
    
    # Determine Cameroonian grading classification
    if total_mark >= 80.0:
        letter_grade = 'A'
        grade_point = 4.0
        academic_status = 'Excellent'
        at_risk = False
    elif total_mark >= 70.0:
        letter_grade = 'B+'
        grade_point = 3.5
        academic_status = 'Very Good'
        at_risk = False
    elif total_mark >= 60.0:
        letter_grade = 'B'
        grade_point = 3.0
        academic_status = 'Good'
        at_risk = False
    elif total_mark >= 55.0:
        letter_grade = 'C+'
        grade_point = 2.5
        academic_status = 'Fairly Good'
        at_risk = False
    elif total_mark >= 50.0:
        letter_grade = 'C'
        grade_point = 2.0
        academic_status = 'Satisfactory'
        at_risk = False
    elif total_mark >= 45.0:
        letter_grade = 'D+'
        grade_point = 1.5
        academic_status = 'Weak'
        at_risk = True
    elif total_mark >= 40.0:
        letter_grade = 'D'
        grade_point = 1.0
        academic_status = 'Very Weak'
        at_risk = True
    else:
        letter_grade = 'F'
        grade_point = 0.0
        academic_status = 'Fail'
        at_risk = True
        
    return {
        "predicted_total_mark": total_mark,
        "grade_point": grade_point,
        "letter_grade": letter_grade,
        "academic_status": academic_status,
        "at_risk": at_risk
    }

# Self-test validation block
if __name__ == '__main__':
    print("Executing self-test suite for 'calculate_cameroon_gpa'...")
    
    # Test case 1: Perfect score
    res1 = calculate_cameroon_gpa(100, 100)
    assert res1["predicted_total_mark"] == 100.0
    assert res1["grade_point"] == 4.0
    assert res1["letter_grade"] == 'A'
    assert res1["at_risk"] is False
    
    # Test case 2: Balanced Satisfactory Pass (CA 50, Exam 50)
    res2 = calculate_cameroon_gpa(50, 50)
    assert res2["predicted_total_mark"] == 50.0
    assert res2["grade_point"] == 2.0
    assert res2["letter_grade"] == 'C'
    assert res2["at_risk"] is False
    
    # Test case 3: Boundary weak grade (CA 60, Exam 40 -> 60*0.3 + 40*0.7 = 18 + 28 = 46.0)
    res3 = calculate_cameroon_gpa(60, 40)
    assert res3["predicted_total_mark"] == 46.0
    assert res3["grade_point"] == 1.5
    assert res3["letter_grade"] == 'D+'
    assert res3["at_risk"] is True
    
    # Test case 4: Failure boundary (<40.0)
    res4 = calculate_cameroon_gpa(30, 30)
    assert res4["predicted_total_mark"] == 30.0
    assert res4["grade_point"] == 0.0
    assert res4["letter_grade"] == 'F'
    assert res4["at_risk"] is True

    print("Success: All test assertions passed successfully!")
