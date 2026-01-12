 
<?php
require_once __DIR__ . '/../model/CandidatureModel.php';
require_once __DIR__ . '/../model/UserModel.php';

class CandidatureController {
    public static function index($etudiant_id = null, $offre_id = null, $statut = null) {
        return json_encode([
            'status' => 'success',
            'data' => CandidatureModel::all($etudiant_id, $offre_id, $statut)
        ]);
    }

    public static function show($id) {
        $candidature = CandidatureModel::find($id);
        if ($candidature) {
            // enrich with student info when available
            if (!empty($candidature['etudiant_id'])) {
                $student = UserModel::find($candidature['etudiant_id']);
                if ($student) {
                    $candidature['etudiant_nom'] = trim(($student['first_name'] ?? '') . ' ' . ($student['last_name'] ?? ''));
                    $candidature['etudiant_email'] = $student['email'] ?? null;
                    $candidature['student_details'] = $student;
                }
            }
            return json_encode(['status'=>'success','data'=>$candidature]);
        } else {
            return json_encode(['status'=>'error','message'=>'Candidature not found']);
        }
    }

    public static function store($etudiant_id, $offre_id, $statut = 'en_attente') {
        try {
            $result = CandidatureModel::create($etudiant_id, $offre_id, $statut);
            return json_encode([
                'status' => $result ? 'success' : 'error',
                'message' => $result ? 'Candidature created' : 'Failed to create candidature'
            ]);
        } catch (PDOException $e) {
            return json_encode([
                'status' => 'error',
                'message' => 'Database error: ' . $e->getMessage()
            ]);
        } catch (Exception $e) {
            return json_encode([
                'status' => 'error',
                'message' => 'Server error: ' . $e->getMessage()
            ]);
        }
    }

    public static function updateStatus($id, $statut) {
        try {
            $result = CandidatureModel::updateStatus($id, $statut);
            return json_encode([
                'status' => $result ? 'success' : 'error',
                'message' => $result ? 'Candidature status updated' : 'Failed to update candidature'
            ]);
        } catch (PDOException $e) {
            return json_encode(['status' => 'error','message' => 'Database error: ' . $e->getMessage()]);
        } catch (Exception $e) {
            return json_encode(['status' => 'error','message' => 'Server error: ' . $e->getMessage()]);
        }
    }

    public static function destroy($id) {
        $result = CandidatureModel::delete($id);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Candidature deleted' : 'Failed to delete candidature'
        ]);
    }

    public static function getByStudent($etudiant_id) {
        return json_encode([
            'status' => 'success',
            'data' => CandidatureModel::getByStudent($etudiant_id)
        ]);
    }

    public static function getByOffer($offre_id) {
        $rows = CandidatureModel::getByOffer($offre_id);
        // enrich each candidature with student info
        foreach ($rows as &$row) {
            if (!empty($row['etudiant_id'])) {
                $student = UserModel::find($row['etudiant_id']);
                if ($student) {
                    $row['etudiant_nom'] = trim(($student['first_name'] ?? '') . ' ' . ($student['last_name'] ?? ''));
                    $row['etudiant_email'] = $student['email'] ?? null;
                    $row['student_details'] = $student;
                }
            }
        }
        return json_encode([
            'status' => 'success',
            'data' => $rows
        ]);
    }
}
?>