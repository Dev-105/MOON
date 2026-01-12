 
<?php
require_once __DIR__ . '/../model/RapportModel.php';

class RapportController {
    public static function index($stage_id = null) {
        return json_encode([
            'status' => 'success',
            'data' => RapportModel::all($stage_id)
        ]);
    }

    public static function show($id) {
        $rapport = RapportModel::find($id);
        if ($rapport) {
            return json_encode(['status'=>'success','data'=>$rapport]);
        } else {
            return json_encode(['status'=>'error','message'=>'Rapport not found']);
        }
    }

    public static function store($stage_id, $fichier) {
        $result = RapportModel::create($stage_id, $fichier);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Rapport created' : 'Failed to create rapport'
        ]);
    }

    public static function edit($id, $fichier = null) {
        $result = RapportModel::update($id, $fichier);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Rapport updated' : 'Failed to update rapport'
        ]);
    }

    public static function destroy($id) {
        $result = RapportModel::delete($id);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Rapport deleted' : 'Failed to delete rapport'
        ]);
    }
}
?>