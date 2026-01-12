 
<?php
require_once __DIR__ . '/../model/StageModel.php';

class StageController {
    public static function index($etudiant_id = null, $entreprise_id = null, $encadrant_id = null, $etat = null) {
        return json_encode([
            'status' => 'success',
            'data' => StageModel::all($etudiant_id, $entreprise_id, $encadrant_id, $etat)
        ]);
    }

    public static function show($id) {
        $stage = StageModel::find($id);
        if ($stage) {
            return json_encode(['status'=>'success','data'=>$stage]);
        } else {
            return json_encode(['status'=>'error','message'=>'Stage not found']);
        }
    }

    public static function store($etudiant_id, $entreprise_id, $encadrant_id = null, $offre_id = null, $date_debut = null, $date_fin = null, $etat = 'en_cours') {
        $result = StageModel::create($etudiant_id, $entreprise_id, $encadrant_id, $offre_id, $date_debut, $date_fin, $etat);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Stage created' : 'Failed to create stage'
        ]);
    }

    public static function edit($id, $encadrant_id = null, $date_debut = null, $date_fin = null, $etat = null, $note_finale = null) {
        $result = StageModel::update($id, $encadrant_id, $date_debut, $date_fin, $etat, $note_finale);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Stage updated' : 'Failed to update stage'
        ]);
    }

    public static function destroy($id) {
        $result = StageModel::delete($id);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Stage deleted' : 'Failed to delete stage'
        ]);
    }

    public static function getDetails($stage_id) {
        $details = StageModel::getDetails($stage_id);
        if ($details) {
            return json_encode(['status'=>'success','data'=>$details]);
        } else {
            return json_encode(['status'=>'error','message'=>'Stage details not found']);
        }
    }
}
?>