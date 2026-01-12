 
<?php
require_once __DIR__ . '/../model/LogModel.php';

class LogController {
    public static function index($utilisateur_id = null, $date_debut = null, $date_fin = null) {
        return json_encode([
            'status' => 'success',
            'data' => LogModel::all($utilisateur_id, $date_debut, $date_fin)
        ]);
    }

    public static function store($utilisateur_id = null, $action) {
        $result = LogModel::create($utilisateur_id, $action);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Log created' : 'Failed to create log'
        ]);
    }

    public static function destroy($id) {
        $result = LogModel::delete($id);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Log deleted' : 'Failed to delete log'
        ]);
    }

    public static function getStatistics() {
        $stats = LogModel::getStatistics();
        return json_encode([
            'status' => 'success',
            'data' => $stats
        ]);
    }
}
?>