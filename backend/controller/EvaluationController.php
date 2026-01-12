 
<?php
require_once __DIR__ . '/../model/EvaluationModel.php';

class EvaluationController {
    public static function index($stage_id = null, $type = null) {
        return json_encode([
            'status' => 'success',
            'data' => EvaluationModel::all($stage_id, $type)
        ]);
    }

    public static function show($id) {
        $evaluation = EvaluationModel::find($id);
        if ($evaluation) {
            return json_encode(['status'=>'success','data'=>$evaluation]);
        } else {
            return json_encode(['status'=>'error','message'=>'Evaluation not found']);
        }
    }

    public static function store($stage_id, $type, $note, $commentaire = null) {
        $result = EvaluationModel::create($stage_id, $type, $note, $commentaire);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Evaluation created' : 'Failed to create evaluation'
        ]);
    }

    public static function edit($id, $note = null, $commentaire = null) {
        $result = EvaluationModel::update($id, $note, $commentaire);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Evaluation updated' : 'Failed to update evaluation'
        ]);
    }

    public static function destroy($id) {
        $result = EvaluationModel::delete($id);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Evaluation deleted' : 'Failed to delete evaluation'
        ]);
    }

    public static function getByStage($stage_id) {
        return json_encode([
            'status' => 'success',
            'data' => EvaluationModel::getByStage($stage_id)
        ]);
    }
}
?>