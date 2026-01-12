<?php
require_once __DIR__ . '/../model/CompanyModel.php';

class CompanyController {
    public static function index($search = null) {
        $companies = CompanyModel::all($search);
        // Remove passwords from all companies
        foreach ($companies as &$company) {
            unset($company['password']);
        }
        return json_encode([
            'status' => 'success',
            'data' => $companies
        ]);
    }

    public static function show($id) {
        $company = CompanyModel::find($id);
        if ($company) {
            unset($company['password']);
            return json_encode(['status'=>'success','data'=>$company]);
        } else {
            return json_encode(['status'=>'error','message'=>'Company not found']);
        }
    }

    public static function store($nom, $email, $password, $phone = null, $ville = null, $description = null) {
        $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
        
        $result = CompanyModel::create($nom, $email, $hashedPassword, $phone, $ville, $description);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Company created' : 'Failed to create company'
        ]);
    }

    public static function edit($id, $nom = null, $email = null, $password = null, $phone = null, $ville = null, $description = null) {
        if ($password) {
            $password = password_hash($password, PASSWORD_DEFAULT);
        }
        
        $result = CompanyModel::update($id, $nom, $email, $password, $phone, $ville, $description);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Company updated' : 'Failed to update company'
        ]);
    }

    public static function destroy($id) {
        $result = CompanyModel::delete($id);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Company deleted' : 'Failed to delete company'
        ]);
    }
}
?>